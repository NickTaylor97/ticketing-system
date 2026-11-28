import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource, EntityManager, In } from "typeorm";
import { Event, InventoryPool, Reservation, User } from "../../db/entities";

type Transaction = EntityManager;

export type CreateHoldInput = {
  userId: string;
  eventId: string;
  items: { inventoryPoolId: string; quantity: number }[];
  expiresAt: Date;
};

@Injectable()
export class ReservationsRepository {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  // Requires physical ticket rows with nullable reservation_id. No retries:
  // lock errors (including PostgreSQL 55P03) propagate after rollback.
  async createHold(
    tx: Transaction,
    input: CreateHoldInput,
  ): Promise<{ reservation: Reservation; ticketIds: string[] }> {
    const items = input.items
      .map((item) => ({
        ...item,
        inventoryPoolId: item.inventoryPoolId.toLowerCase(),
      }))
      .sort((a, b) => a.inventoryPoolId.localeCompare(b.inventoryPoolId));
    const poolIds = items.map((item) => item.inventoryPoolId);
    if (
      !items.length ||
      new Set(poolIds).size !== items.length ||
      items.some(
        (item) =>
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > 2147483647,
      )
    ) {
      throw new BadRequestException(
        "Select distinct pools with positive 32-bit ticket quantities.",
      );
    }

    await this.lockUser(tx, input.userId);
    const event = await this.lockEvent(tx, input.eventId);
    const pools = await tx.getRepository(InventoryPool).findBy({
      id: In(poolIds),
      eventId: input.eventId,
    });
    if (pools.length !== items.length)
      throw new NotFoundException("Inventory pool not found for this event.");
    if (pools.some((pool) => pool.allocationType !== "unallocated")) {
      throw new BadRequestException("Allocated seating is not supported yet.");
    }

    const now = await this.getDatabaseTime(tx);
    this.assertOnSale(event, now);
    this.getExpiry(input.expiresAt, event.startsAt, now);

    // Lock this user's pending hold before checking the one-pending-hold rule.
    const previous: { id: string; expired: boolean }[] = await tx.query(
      `
      SELECT id, expires_at <= $3 AS expired FROM reservations
      WHERE user_id = $1 AND event_id = $2 AND status = 'pending'
      ORDER BY id FOR UPDATE NOWAIT
    `,
      [input.userId, input.eventId, now],
    );
    if (previous.some((hold) => !hold.expired)) {
      throw new ConflictException(
        "You already have an active reservation for this event.",
      );
    }
    const expiredIds = new Set(previous.map((hold) => hold.id));
    const ticketIds: string[] = [];

    for (const item of items) {
      const selected: { id: string }[] = await tx.query(
        `
        SELECT id FROM tickets
        WHERE inventory_pool_id = $1 AND reservation_id IS NULL
        ORDER BY id LIMIT $2 FOR UPDATE SKIP LOCKED
      `,
        [item.inventoryPoolId, item.quantity],
      );
      const visited: string[] = [];

      while (selected.length < item.quantity) {
        // Lock an eligible parent before touching its tickets; never wait on
        // another reservation while already holding ticket locks.
        const [hold]: { id: string }[] = await tx.query(
          `
          SELECT r.id FROM reservations r
          WHERE (r.status IN ('expired', 'cancelled')
            OR (r.status = 'pending' AND r.expires_at <= $2))
            AND NOT (r.id = ANY($3::uuid[]))
            AND EXISTS (SELECT 1 FROM tickets t
              WHERE t.reservation_id = r.id AND t.inventory_pool_id = $1)
          ORDER BY r.expires_at, r.id
          LIMIT 1 FOR UPDATE OF r SKIP LOCKED
        `,
          [item.inventoryPoolId, now, visited],
        );
        if (!hold)
          throw new ConflictException(
            `Not enough tickets available in pool ${item.inventoryPoolId}.`,
          );
        visited.push(hold.id);

        const reclaimed: { id: string }[] = await tx.query(
          `
          SELECT id FROM tickets
          WHERE inventory_pool_id = $1 AND reservation_id = $2
          ORDER BY id LIMIT $3 FOR UPDATE SKIP LOCKED
        `,
          [item.inventoryPoolId, hold.id, item.quantity - selected.length],
        );
        if (reclaimed.length) expiredIds.add(hold.id);
        selected.push(...reclaimed);
      }
      ticketIds.push(...selected.map((ticket) => ticket.id));
    }

    if (expiredIds.size) {
      await tx.query(
        `
        UPDATE reservations SET status = 'expired', updated_at = clock_timestamp()
        WHERE id = ANY($1::uuid[]) AND status = 'pending'
      `,
        [[...expiredIds]],
      );
    }

    const insertTime = await this.getDatabaseTime(tx);
    this.assertOnSale(event, insertTime);
    const expiresAt = this.getExpiry(
      input.expiresAt,
      event.startsAt,
      insertTime,
    );
    const reservations = tx.getRepository(Reservation);
    const reservation = await reservations.save(
      reservations.create({
        userId: input.userId,
        eventId: input.eventId,
        expiresAt,
        status: "pending",
      }),
    );
    // A SELECT wrapper gives a stable row-array result for the UPDATE count.
    const assigned: { id: string }[] = await tx.query(
      `
      WITH assigned AS (
        UPDATE tickets SET reservation_id = $1
        WHERE id = ANY($2::uuid[]) RETURNING id
      ) SELECT id FROM assigned
    `,
      [reservation.id, ticketIds],
    );
    if (assigned.length !== ticketIds.length) {
      throw new ConflictException("Could not assign every requested ticket.");
    }
    return { reservation, ticketIds };
  }

  async confirmReservation(
    eventId: string,
    reservationId: string,
    userId: string,
  ): Promise<Reservation> {
    return this.db.transaction("READ COMMITTED", async (tx) => {
      const reservations = tx.getRepository(Reservation);

      const reservation = await reservations
        .createQueryBuilder("reservation")
        .where("reservation.id = :reservationId", { reservationId })
        .andWhere("reservation.eventId = :eventId", { eventId })
        .andWhere("reservation.userId = :userId", { userId })
        .setLock("pessimistic_write")
        .getOne();

      if (!reservation) {
        throw new NotFoundException("Reservation not found.");
      }

      // Repeated requests succeed, even after the original hold deadline.
      if (reservation.status === "confirmed") {
        return reservation;
      }

      if (reservation.status !== "pending") {
        throw new ConflictException(
          `Cannot confirm a ${reservation.status} reservation.`,
        );
      }

      // Check expiry using database time at the actual update.
      const result = await reservations
        .createQueryBuilder()
        .update(Reservation)
        .set({
          status: "confirmed",
          updatedAt: () => "clock_timestamp()",
        })
        .where("id = :reservationId", { reservationId })
        .andWhere("status = :status", { status: "pending" })
        .andWhere("expires_at > clock_timestamp()")
        .execute();

      if (result.affected !== 1) {
        throw new ConflictException("Your reservation has expired.");
      }

      return reservations.findOneByOrFail({ id: reservationId });
    });
  }

  private async lockUser(tx: Transaction, userId: string) {
    // Serialize this user's creates, even for selections from different pools.
    const user = await tx
      .getRepository(User)
      .createQueryBuilder("user")
      .select("user.id")
      .where("user.id = :userId", { userId })
      .setLock("for_no_key_update")
      .getOne();
    if (!user) throw new NotFoundException("User not found.");
  }

  private async lockEvent(tx: Transaction, eventId: string) {
    const event = await tx
      .getRepository(Event)
      .createQueryBuilder("event")
      .where("event.id = :eventId", { eventId })
      .setLock("pessimistic_read")
      .getOne();
    if (!event) throw new NotFoundException("Event not found.");
    return event;
  }

  private async getDatabaseTime(tx: Transaction) {
    const result: { now: string }[] = await tx.query(
      "select clock_timestamp()::text as now",
    );
    return new Date(result[0].now);
  }

  private assertOnSale(event: Event, now: Date) {
    if (event.status !== "published" || event.startsAt <= now) {
      throw new ConflictException(
        "This event is not available for reservations.",
      );
    }
  }

  private getExpiry(requestedExpiry: Date, eventStartsAt: Date, now: Date) {
    const expiresAt = new Date(
      Math.min(requestedExpiry.getTime(), eventStartsAt.getTime()),
    );
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= now) {
      throw new BadRequestException(
        "The reservation expiry must be in the future.",
      );
    }
    return expiresAt;
  }
}
