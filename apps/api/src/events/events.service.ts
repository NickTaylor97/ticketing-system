import { BadRequestException, Injectable } from "@nestjs/common";
import type { EventResponseDto } from "./dto/event-response.dto";
import { EventsRepository } from "./repository/events.repository";
import {
  toEventEntity,
  toCreateEventResponseDto,
  toEventResponseDto,
} from "./mappers/event.mapper";
import type { CreateEventResponseDto } from "./dto/create-event-response.dto";
import type { CreateEventDto } from "./dto/create-event.dto";

@Injectable()
export class EventsService {
  constructor(private readonly eventsRepository: EventsRepository) {}

  async create(dto: CreateEventDto): Promise<CreateEventResponseDto> {
    if (
      dto.inventoryPools.some((pool) => pool.allocationType === "allocated")
    ) {
      throw new BadRequestException(
        "Reserved seating requires a seating plan and is not available yet. Use unallocated inventory pools to publish this event.",
      );
    }
    const entity = toEventEntity(dto);
    const event = await this.eventsRepository.create(entity);
    return toCreateEventResponseDto(event);
  }

  async findAll(): Promise<EventResponseDto[]> {
    const events = await this.eventsRepository.findPublished();
    return events.map(toEventResponseDto);
  }
}
