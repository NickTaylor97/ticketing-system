import {
  Entity,
  Index,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { InventoryPool } from "./inventory-pool.entity";
import { TicketType } from "./ticket-type.entity";
import { Reservation } from "./reservation.entity";

@Entity("tickets")
@Index("tickets_inventory_pool_id_idx", ["inventoryPool"])
export class Ticket {
  @PrimaryGeneratedColumn("uuid", {
    primaryKeyConstraintName: "tickets_pkey",
  })
  id!: string;

  @ManyToOne(() => InventoryPool, { nullable: false })
  @JoinColumn({ name: "inventory_pool_id" })
  inventoryPool!: Relation<InventoryPool>;

  @ManyToOne(() => TicketType, {
    nullable: true,
    onDelete: "RESTRICT",
  })
  @JoinColumn({
    name: "ticket_type_id",
    foreignKeyConstraintName: "tickets_ticket_type_id_ticket_types_id_fk",
  })
  ticketType!: Relation<TicketType> | null;

  @ManyToOne(() => Reservation, (reservation) => reservation.tickets, {
    nullable: true,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "reservation_id" })
  reservation!: Relation<Reservation> | null;
}
