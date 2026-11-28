import { BadRequestException } from "@nestjs/common";
import { localDateTimeToDate } from "../../common/utils/local-date-time.util";
import type { CreateTicketTypeDto } from "../dto/create-event.dto";
import type { TicketTypeResponseDto } from "../dto/ticket-type-response.dto";
import { TicketType } from "../../db/entities";

export function toTicketTypeEntities(
  dtos: CreateTicketTypeDto[],
  timeZone: string,
  eventStartsAt: Date,
): TicketType[] {
  return dtos.map((dto: CreateTicketTypeDto, index) => {
    const label = `Ticket row ${index + 1}`;
    const [dollars, cents = ""] = dto.price.split(".");
    const priceCents = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
    const salesOpenAt = localDateTimeToDate(
      dto.salesOpenAtLocal,
      timeZone,
      `${label} on-sale date`,
    );
    if (salesOpenAt > eventStartsAt) {
      throw new BadRequestException(
        `${label}: the on-sale date must be on or before the event starts.`,
      );
    }
    return Object.assign(new TicketType(), {
      name: dto.name,
      priceCents,
      currency: "NZD",
      salesOpenAt,
    });
  });
}

export function toTicketTypeResponseDto(
  ticket: TicketType,
): TicketTypeResponseDto {
  return {
    id: ticket.id,
    name: ticket.name,
    priceCents: ticket.priceCents,
    currency: ticket.currency,
    salesOpenAt: ticket.salesOpenAt.toISOString(),
  };
}
