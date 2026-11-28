import { Event } from "./event.entity";
import { EventApproval } from "./event-approval.entity";
import { InventoryPool } from "./inventory-pool.entity";
import { TicketType } from "./ticket-type.entity";
import { Ticket } from "./ticket.entity";
import { User } from "./user.entity";
import { Reservation } from "./reservation.entity";
import { IdempotencyRequest } from "./idempotency-request.entity";

export {
  Event,
  EventApproval,
  InventoryPool,
  TicketType,
  Ticket,
  User,
  Reservation,
  IdempotencyRequest,
};

export const databaseEntities = [
  Event,
  EventApproval,
  InventoryPool,
  TicketType,
  Ticket,
  User,
  Reservation,
  IdempotencyRequest,
];
