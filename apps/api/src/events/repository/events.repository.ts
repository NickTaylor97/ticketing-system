import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Event } from "../../db/entities";

@Injectable()
export class EventsRepository {
  constructor(
    @InjectRepository(Event) private readonly events: Repository<Event>,
  ) {}

  create(event: Event): Promise<Event> {
    return this.events.manager.transaction(async (tx) => {
      // Cascades save the pools and ticket types before generating ticket rows.
      const saved = await tx.save(Event, event);
      for (const pool of saved.inventoryPools) {
        if (pool.allocationType !== "unallocated") continue;
        await tx.query(
          `INSERT INTO tickets (inventory_pool_id)
           SELECT $1::uuid FROM generate_series(1, $2::integer)`,
          [pool.id, pool.capacity],
        );
      }
      return saved;
    });
  }

  findPublished(): Promise<Event[]> {
    return this.events.find({
      where: { status: "published" },
      relations: { inventoryPools: { ticketTypes: true } },
    });
  }
}
