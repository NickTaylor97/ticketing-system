import { Injectable } from "@nestjs/common";
import { TicketsRepository } from "./repository/tickets.repository";
import type { MyTicketResponseDto } from "./dto/my-ticket-response.dto";

@Injectable()
export class TicketsService {
  constructor(private readonly ticketsRepository: TicketsRepository) {}

  async findMine(userId: string): Promise<{ tickets: MyTicketResponseDto[] }> {
    const tickets = await this.ticketsRepository.findConfirmedForUser(userId);
    return {
      tickets: tickets.map((ticket) => {
        const event = ticket.inventoryPool.event;
        return {
          id: ticket.id,
          reservationId: ticket.reservation!.id,
          event: {
            id: event.id,
            name: event.name,
            startsAt: event.startsAt.toISOString(),
            timeZone: event.timeZone,
            venue: event.venue,
            status: event.status,
          },
          inventoryPool: {
            name: ticket.inventoryPool.name,
            allocationType: ticket.inventoryPool.allocationType,
          },
          ticketType: ticket.ticketType?.name ?? null,
        };
      }),
    };
  }
}
