import { Injectable } from "@nestjs/common";
import { ReservationsRepository } from "./repository/reservations.repository";
import { CreateReservationDto } from "./dto/create-reservation.dto";
import { IdempotencyService } from "../idempotency/idempotency.service";

@Injectable()
export class ReservationsService {
  // Example policy; this can come from configuration.
  private readonly holdDurationMs = 10 * 60 * 1000;

  constructor(
    private readonly reservationsRepository: ReservationsRepository,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  create(
    eventId: string,
    userId: string,
    dto: CreateReservationDto,
    idempotencyKey: string,
  ) {
    const items = dto.items
      .map((item) => ({
        inventoryPoolId: item.inventoryPoolId.toLowerCase(),
        quantity: item.quantity,
      }))
      .sort((a, b) => a.inventoryPoolId.localeCompare(b.inventoryPoolId));

    return this.idempotencyService.execute(
      {
        userId,
        eventId,
        operation: "reserve",
        idempotencyKey,
        request: { items },
      },
      (tx) =>
        this.reservationsRepository.createHold(tx, {
          eventId,
          userId,
          items,
          expiresAt: new Date(Date.now() + this.holdDurationMs),
        }),
    );
  }

  confirm(eventId: string, reservationId: string, userId: string) {
    return this.reservationsRepository.confirmReservation(
      eventId,
      reservationId,
      userId,
    );
  }
}
