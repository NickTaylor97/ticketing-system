import {
  Entity,
  Column,
  Check,
  Index,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  type Relation,
} from "typeorm";
import { Event } from "./event.entity";
import { TicketType } from "./ticket-type.entity";

@Entity("inventory_pools")
@Check("inventory_pools_capacity_positive", `"inventory_pools"."capacity" > 0`)
@Check(
  "inventory_pools_allocation_type_valid",
  `"inventory_pools"."allocation_type" in ('unallocated', 'allocated')`,
)
@Index("inventory_pools_event_id_idx", ["eventId"])
export class InventoryPool {
  @PrimaryGeneratedColumn("uuid", {
    primaryKeyConstraintName: "inventory_pools_pkey",
  })
  id!: string;

  @Column({ name: "event_id", type: "uuid" })
  eventId!: string;

  @Column({ name: "name", type: "text" })
  name!: string;

  @Column({ name: "allocation_type", type: "text", default: "unallocated" })
  allocationType!: "unallocated" | "allocated";

  @Column({ name: "capacity", type: "integer" })
  capacity!: number;

  @ManyToOne(() => Event, (related) => related.inventoryPools, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "NO ACTION",
    orphanedRowAction: "disable",
  })
  @JoinColumn({
    name: "event_id",
    foreignKeyConstraintName: "inventory_pools_event_id_events_id_fk",
  })
  event!: Relation<Event>;

  @OneToMany(() => TicketType, (related) => related.inventoryPool, {
    cascade: ["insert"],
  })
  ticketTypes!: Relation<TicketType[]>;
}
