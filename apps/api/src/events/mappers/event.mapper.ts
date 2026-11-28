import { Event } from "../../db/entities";
import type { CreateEventDto } from "../dto/create-event.dto";
import type { EventResponseDto } from "../dto/event-response.dto";
import type { CreateEventResponseDto } from "../dto/create-event-response.dto";
import { eventCoverImage } from "../event-categories";
import { localDateTimeToDate } from "../../common/utils/local-date-time.util";
import {
  toInventoryPoolEntity,
  toInventoryPoolResponseDto,
} from "./inventory-pool.mapper";

// Accepts a DTO that has passed the application's transforming ValidationPipe.
export function toEventEntity(dto: CreateEventDto): Event {
  const { title, category, venue, description, timeZone, startsAtLocal } = dto;
  const startsAt = localDateTimeToDate(startsAtLocal, timeZone, "Event start");
  return Object.assign(new Event(), {
    name: title,
    category,
    startsAt,
    timeZone,
    venue,
    description,
    image: eventCoverImage(category),
    status: "published",
    inventoryPools: dto.inventoryPools.map((pool) =>
      toInventoryPoolEntity(pool, timeZone, startsAt),
    ),
  });
}

export function toEventResponseDto(event: Event): EventResponseDto {
  return {
    id: event.id,
    title: event.name,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    timeZone: event.timeZone,
    venue: event.venue,
    description: event.description,
    image: eventCoverImage(event.category),
    tag: event.tag,
    featured: event.featured,
    inventoryPools: event.inventoryPools.map(toInventoryPoolResponseDto),
  };
}

export function toCreateEventResponseDto(event: Event): CreateEventResponseDto {
  return {
    ...toEventResponseDto(event),
    status: event.status,
  };
}
