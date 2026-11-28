import type { CreateInventoryPoolDto } from "../dto/create-event.dto";
import type { InventoryPoolResponseDto } from "../dto/inventory-pool-response.dto";
import { InventoryPool } from "../../db/entities";
import {
  toTicketTypeEntities,
  toTicketTypeResponseDto,
} from "./ticket-type.mapper";

export function toInventoryPoolEntity(
  dto: CreateInventoryPoolDto,
  timeZone: string,
  eventStartsAt: Date,
): InventoryPool {
  return Object.assign(new InventoryPool(), {
    name: dto.name,
    allocationType: dto.allocationType,
    capacity: dto.capacity,
    ticketTypes: toTicketTypeEntities(dto.ticketTypes, timeZone, eventStartsAt),
  });
}

export function toInventoryPoolResponseDto(
  pool: InventoryPool,
): InventoryPoolResponseDto {
  return {
    id: pool.id,
    name: pool.name,
    allocationType: pool.allocationType,
    capacity: pool.capacity,
    ticketTypes: pool.ticketTypes.map(toTicketTypeResponseDto),
  };
}
