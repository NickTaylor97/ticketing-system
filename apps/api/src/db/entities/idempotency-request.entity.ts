import {
  Entity,
  Column,
  Check,
  Index,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  type Relation,
} from "typeorm";
import { Event } from "./event.entity";
import { User } from "./user.entity";

@Entity("idempotency_requests")
@Check(
  "idempotency_requests_operation_nonempty",
  `length(trim("idempotency_requests"."operation")) > 0`,
)
@Check(
  "idempotency_requests_request_hash_nonempty",
  `length(trim("idempotency_requests"."request_hash")) > 0`,
)
@Check(
  "idempotency_requests_updated_after_creation",
  `"idempotency_requests"."updated_at" >= "idempotency_requests"."created_at"`,
)
@Index(
  "idempotency_requests_scope_key_unique",
  ["userId", "eventId", "operation", "idempotencyKey"],
  { unique: true },
)
export class IdempotencyRequest {
  @PrimaryGeneratedColumn("uuid", {
    primaryKeyConstraintName: "idempotency_requests_pkey",
  })
  id!: string;

  @Column({ name: "user_id", type: "uuid" })
  userId!: string;

  @Column({ name: "event_id", type: "uuid" })
  eventId!: string;

  @Column({ name: "operation", type: "text" })
  operation!: string;

  @Column({ name: "idempotency_key", type: "uuid" })
  idempotencyKey!: string;

  @Column({ name: "request_hash", type: "text" })
  requestHash!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;

  @ManyToOne(() => User, {
    nullable: false,
    onDelete: "RESTRICT",
    onUpdate: "NO ACTION",
    orphanedRowAction: "disable",
  })
  @JoinColumn({
    name: "user_id",
    foreignKeyConstraintName: "idempotency_requests_user_id_users_id_fk",
  })
  user!: Relation<User>;

  @ManyToOne(() => Event, {
    nullable: false,
    onDelete: "RESTRICT",
    onUpdate: "NO ACTION",
    orphanedRowAction: "disable",
  })
  @JoinColumn({
    name: "event_id",
    foreignKeyConstraintName: "idempotency_requests_event_id_events_id_fk",
  })
  event!: Relation<Event>;
}
