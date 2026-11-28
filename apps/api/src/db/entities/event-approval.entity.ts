import {
  Entity,
  Column,
  Check,
  Unique,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { Event } from "./event.entity";
import { User } from "./user.entity";

@Entity("event_approvals")
@Unique("event_approvals_event_type_unique", ["eventId", "type"])
@Check(
  "event_approvals_status_valid",
  `"event_approvals"."status" in ('pending', 'approved', 'rejected')`,
)
export class EventApproval {
  @PrimaryGeneratedColumn("uuid", {
    primaryKeyConstraintName: "event_approvals_pkey",
  })
  id!: string;

  @Column({ name: "event_id", type: "uuid" })
  eventId!: string;

  @Column({ name: "type", type: "text" })
  type!: string;

  @Column({ name: "status", type: "text", default: "pending" })
  status!: "pending" | "approved" | "rejected";

  @Column({ name: "context", type: "jsonb" })
  context!: Record<string, unknown>;

  @Column({ name: "created_at", type: "timestamptz", default: () => "now()" })
  createdAt!: Date;

  @Column({ name: "resolved_at", type: "timestamptz", nullable: true })
  resolvedAt!: Date | null;

  @Column({ name: "resolved_by", type: "uuid", nullable: true })
  resolvedBy!: string | null;

  @ManyToOne(() => Event, {
    nullable: false,
    onDelete: "CASCADE",
    onUpdate: "NO ACTION",
    orphanedRowAction: "disable",
  })
  @JoinColumn({
    name: "event_id",
    foreignKeyConstraintName: "event_approvals_event_id_events_id_fk",
  })
  event!: Relation<Event>;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: "SET NULL",
    onUpdate: "NO ACTION",
    orphanedRowAction: "disable",
  })
  @JoinColumn({
    name: "resolved_by",
    foreignKeyConstraintName: "event_approvals_resolved_by_users_id_fk",
  })
  resolver!: Relation<User> | null;
}
