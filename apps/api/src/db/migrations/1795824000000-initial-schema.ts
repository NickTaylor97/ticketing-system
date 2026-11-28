import type { MigrationInterface, QueryRunner } from "typeorm";

// Ported from drizzle/0000_initial.sql; no dependency on Drizzle at runtime.
export class InitialSchema1795824000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"time_zone" text DEFAULT 'Pacific/Auckland' NOT NULL,
	"venue" text NOT NULL,
	"description" text NOT NULL,
	"image" text NOT NULL,
	"tag" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_status_valid" CHECK ("events"."status" in ('draft', 'published', 'cancelled'))
);
    `);
    await queryRunner.query(`
CREATE TABLE "event_approvals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"context" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	"resolved_by" uuid,
	CONSTRAINT "event_approvals_event_type_unique" UNIQUE("event_id", "type"),
	CONSTRAINT "event_approvals_status_valid" CHECK ("event_approvals"."status" in ('pending', 'approved', 'rejected'))
);
    `);
    await queryRunner.query(`
CREATE TABLE "idempotency_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"operation" text NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "idempotency_requests_operation_nonempty" CHECK (length(trim("idempotency_requests"."operation")) > 0),
	CONSTRAINT "idempotency_requests_request_hash_nonempty" CHECK (length(trim("idempotency_requests"."request_hash")) > 0),
	CONSTRAINT "idempotency_requests_updated_after_creation" CHECK ("idempotency_requests"."updated_at" >= "idempotency_requests"."created_at")
);
    `);
    await queryRunner.query(`
CREATE TABLE "inventory_pools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"name" text NOT NULL,
	"allocation_type" text DEFAULT 'unallocated' NOT NULL,
	"capacity" integer NOT NULL,
	CONSTRAINT "inventory_pools_capacity_positive" CHECK ("inventory_pools"."capacity" > 0),
	CONSTRAINT "inventory_pools_allocation_type_valid" CHECK ("inventory_pools"."allocation_type" in ('unallocated', 'allocated'))
);
    `);

    await queryRunner.query(`
CREATE TABLE "tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inventory_pool_id" uuid NOT NULL,
	"ticket_type_id" uuid,
	"reservation_id" uuid
);
    `);

    await queryRunner.query(`
CREATE TABLE "reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reservations_status_valid" CHECK ("reservations"."status" in ('pending', 'expired', 'cancelled', 'confirmed')),
	CONSTRAINT "reservations_expiry_after_creation" CHECK ("reservations"."expires_at" > "reservations"."created_at"),
	CONSTRAINT "reservations_updated_after_creation" CHECK ("reservations"."updated_at" >= "reservations"."created_at")
);
    `);
    await queryRunner.query(`
CREATE TABLE "ticket_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inventory_pool_id" uuid NOT NULL,
	"name" text NOT NULL,
	"price_cents" integer NOT NULL,
	"currency" text DEFAULT 'NZD' NOT NULL,
	"sales_open_at" timestamp with time zone NOT NULL,
	CONSTRAINT "ticket_types_price_nonnegative" CHECK ("ticket_types"."price_cents" >= 0)
);
    `);
    await queryRunner.query(`
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"hashed_password" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
    `);
    await queryRunner.query(`
ALTER TABLE "event_approvals" ADD CONSTRAINT "event_approvals_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "event_approvals" ADD CONSTRAINT "event_approvals_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "idempotency_requests" ADD CONSTRAINT "idempotency_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "idempotency_requests" ADD CONSTRAINT "idempotency_requests_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "inventory_pools" ADD CONSTRAINT "inventory_pools_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE restrict ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_ticket_type_id_ticket_types_id_fk" FOREIGN KEY ("ticket_type_id") REFERENCES "public"."ticket_types"("id") ON DELETE restrict ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_inventory_pool_id_inventory_pools_id_fk" FOREIGN KEY ("inventory_pool_id") REFERENCES "public"."inventory_pools"("id") ON DELETE no action ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE no action;
    `);
    await queryRunner.query(`
ALTER TABLE "ticket_types" ADD CONSTRAINT "ticket_types_inventory_pool_id_inventory_pools_id_fk" FOREIGN KEY ("inventory_pool_id") REFERENCES "public"."inventory_pools"("id") ON DELETE cascade ON UPDATE no action;
    `);
    await queryRunner.query(`
CREATE UNIQUE INDEX "idempotency_requests_scope_key_unique" ON "idempotency_requests" USING btree ("user_id","event_id","operation","idempotency_key");
    `);
    await queryRunner.query(`
CREATE INDEX "inventory_pools_event_id_idx" ON "inventory_pools" USING btree ("event_id");
    `);
    await queryRunner.query(`
CREATE INDEX "tickets_inventory_pool_id_idx" ON "tickets" USING btree ("inventory_pool_id");
    `);
    await queryRunner.query(`
CREATE UNIQUE INDEX "reservations_user_event_pending_unique" ON "reservations" USING btree ("user_id","event_id") WHERE "reservations"."status" = 'pending';
    `);
    await queryRunner.query(`
CREATE INDEX "reservations_event_id_idx" ON "reservations" USING btree ("event_id");
    `);
    await queryRunner.query(`
CREATE INDEX "reservations_user_id_idx" ON "reservations" USING btree ("user_id");
    `);
    await queryRunner.query(`
CREATE INDEX "reservations_event_pending_expiry_idx" ON "reservations" USING btree ("event_id","expires_at","id") WHERE "reservations"."status" = 'pending';
    `);
    await queryRunner.query(`
CREATE INDEX "reservations_pending_expires_at_idx" ON "reservations" USING btree ("expires_at") WHERE "reservations"."status" = 'pending';
    `);
    await queryRunner.query(`
CREATE INDEX "ticket_types_inventory_pool_id_idx" ON "ticket_types" USING btree ("inventory_pool_id");
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
DROP TABLE "event_approvals"
    `);
    await queryRunner.query(`
DROP TABLE "idempotency_requests"
    `);
    await queryRunner.query(`
DROP TABLE "tickets"
    `);
    await queryRunner.query(`
DROP TABLE "reservations"
    `);
    await queryRunner.query(`
DROP TABLE "ticket_types"
    `);
    await queryRunner.query(`
DROP TABLE "inventory_pools"
    `);
    await queryRunner.query(`
DROP TABLE "users"
    `);
    await queryRunner.query(`
DROP TABLE "events"
    `);
  }
}
