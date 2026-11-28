import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Ticket } from "../../db/entities";

@Injectable()
export class TicketsRepository {
  constructor(
    @InjectRepository(Ticket) private readonly tickets: Repository<Ticket>,
  ) {}

  findConfirmedForUser(userId: string): Promise<Ticket[]> {
    return this.tickets.find({
      where: { reservation: { userId, status: "confirmed" } },
      relations: {
        reservation: true,
        inventoryPool: { event: true },
        ticketType: true,
      },
      order: {
        inventoryPool: { event: { startsAt: "ASC", id: "ASC" } },
        id: "ASC",
      },
    });
  }
}
