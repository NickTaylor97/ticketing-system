import {
  Entity,
  Column,
  Check,
  Index,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { InventoryPool } from "./inventory-pool.entity";

@Entity("ticket_types")
@Check("ticket_types_price_nonnegative", `"ticket_types"."price_cents" >= 0`)
@Index("ticket_types_inventory_pool_id_idx", ["inventoryPoolId"])
export class TicketType {
  @PrimaryGeneratedColumn("uuid", {
    primaryKeyConstraintName: "ticket_types_pkey",
  })
  id!: string;

  @Column({ name: "inventory_pool_id", type: "uuid" })
  inventoryPoolId!: string;

  @Column({ name: "name", type: "text" })
  name!: string;

  @Column({ name: "price_cents", type: "integer" })
  priceCents!: number;

  @Column({ name: "currency", type: "text", default: "NZD" })
  currency!: string;

  @Column({ name: "sales_open_at", type: "timestamptz" })
  salesOpenAt!: Date;

  @ManyToOne(() => InventoryPool, (related) => related.ticketTypes, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "NO ACTION",
    orphanedRowAction: "disable",
  })
  @JoinColumn({
    name: "inventory_pool_id",
    foreignKeyConstraintName:
      "ticket_types_inventory_pool_id_inventory_pools_id_fk",
  })
  inventoryPool!: Relation<InventoryPool>;
}
