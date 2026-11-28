import type { EventResponseDto } from "./event-response.dto";

export interface CreateEventResponseDto extends EventResponseDto {
  status: string;
}
