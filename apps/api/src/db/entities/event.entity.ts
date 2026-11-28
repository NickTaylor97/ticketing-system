import {
  Entity,
  Column,
  Check,
  PrimaryGeneratedColumn,
  OneToMany,
  type Relation,
} from "typeorm";
import { InventoryPool } from "./inventory-pool.entity";
import { Reservation } from "./reservation.entity";

@Entity("events")
@Check(
  "events_status_valid",
  `"events"."status" in ('draft', 'published', 'cancelled')`,
)
export class Event {
  @PrimaryGeneratedColumn("uuid", { primaryKeyConstraintName: "events_pkey" })
  id!: string;

  @Column({ name: "name", type: "text" })
  name!: string;

  @Column({ name: "category", type: "text" })
  category!: string;

  @Column({ name: "starts_at", type: "timestamptz" })
  startsAt!: Date;

  @Column({ name: "time_zone", type: "text", default: "Pacific/Auckland" })
  timeZone!: string;

  @Column({ name: "venue", type: "text" })
  venue!: string;

  @Column({ name: "description", type: "text" })
  description!: string;

  @Column({ name: "image", type: "text" })
  image!: string;

  @Column({
    name: "tag",
    type: "text",
    array: true,
    default: () => "ARRAY[]::text[]",
  })
  tag!: string[];

  @Column({ name: "featured", type: "boolean", default: false })
  featured!: boolean;

  @Column({ name: "status", type: "text", default: "draft" })
  status!: "draft" | "published" | "cancelled";

  @Column({ name: "created_at", type: "timestamptz", default: () => "now()" })
  createdAt!: Date;

  @OneToMany(() => InventoryPool, (related) => related.event, {
    cascade: ["insert"],
  })
  inventoryPools!: Relation<InventoryPool[]>;

  @OneToMany(() => Reservation, (related) => related.event)
  reservations!: Relation<Reservation[]>;
}
