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
import { User } from "./user.entity";
import { Ticket } from "./ticket.entity";

@Entity("reservations")
@Check(
  "reservations_status_valid",
  `"reservations"."status" in ('pending', 'expired', 'cancelled', 'confirmed')`,
)
@Check(
  "reservations_expiry_after_creation",
  `"reservations"."expires_at" > "reservations"."created_at"`,
)
@Check(
  "reservations_updated_after_creation",
  `"reservations"."updated_at" >= "reservations"."created_at"`,
)
@Index("reservations_user_event_pending_unique", ["userId", "eventId"], {
  unique: true,
  where: '"reservations"."status" = \'pending\'',
})
@Index("reservations_event_id_idx", ["eventId"])
@Index("reservations_user_id_idx", ["userId"])
@Index(
  "reservations_event_pending_expiry_idx",
  ["eventId", "expiresAt", "id"],
  { where: '"reservations"."status" = \'pending\'' },
)
@Index("reservations_pending_expires_at_idx", ["expiresAt"], {
  where: '"reservations"."status" = \'pending\'',
})
export class Reservation {
  @PrimaryGeneratedColumn("uuid", {
    primaryKeyConstraintName: "reservations_pkey",
  })
  id!: string;

  @Column({ name: "user_id", type: "uuid" })
  userId!: string;

  @Column({ name: "event_id", type: "uuid" })
  eventId!: string;

  @Column({ name: "status", type: "text", default: "pending" })
  status!: "pending" | "expired" | "cancelled" | "confirmed";

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt!: Date;

  @Column({ name: "created_at", type: "timestamptz", default: () => "now()" })
  createdAt!: Date;

  @Column({ name: "updated_at", type: "timestamptz", default: () => "now()" })
  updatedAt!: Date;

  @ManyToOne(() => User, (related) => related.reservations, {
    nullable: false,
    onDelete: "RESTRICT",
    onUpdate: "NO ACTION",
    orphanedRowAction: "disable",
  })
  @JoinColumn({
    name: "user_id",
    foreignKeyConstraintName: "reservations_user_id_users_id_fk",
  })
  user!: Relation<User>;

  @ManyToOne(() => Event, (related) => related.reservations, {
    nullable: false,
    onDelete: "RESTRICT",
    onUpdate: "NO ACTION",
    orphanedRowAction: "disable",
  })
  @JoinColumn({
    name: "event_id",
    foreignKeyConstraintName: "reservations_event_id_events_id_fk",
  })
  event!: Relation<Event>;

  @OneToMany(() => Ticket, (ticket) => ticket.reservation)
  tickets!: Relation<Ticket[]>;
}
