export interface MyTicketResponseDto {
  id: string;
  reservationId: string;
  event: {
    id: string;
    name: string;
    startsAt: string;
    timeZone: string;
    venue: string;
    status: "draft" | "published" | "cancelled";
  };
  inventoryPool: {
    name: string;
    allocationType: "unallocated" | "allocated";
  };
  ticketType: string | null;
}
