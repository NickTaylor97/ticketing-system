import type { TicketTypeResponseDto } from "./ticket-type-response.dto";

export interface InventoryPoolResponseDto {
  id: string;
  name: string;
  allocationType: "unallocated" | "allocated";
  capacity: number;
  ticketTypes: TicketTypeResponseDto[];
}
