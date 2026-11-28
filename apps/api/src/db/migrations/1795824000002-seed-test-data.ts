import type { MigrationInterface, QueryRunner } from "typeorm";

// Frozen SQL from the root seed reference: independent of future entity changes.
export class SeedTestData1795824000002 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // Only newly inserted events receive pools/tickets. Existing graphs from
    // the former startup service are preserved, including any test edits.
    await queryRunner.query(`
WITH seeded_events AS (
INSERT INTO "events" ("id", "name", "category", "starts_at", "time_zone", "venue", "description", "image", "tag", "featured", "status")
VALUES
  ('e0000000-0000-4000-8000-000000000001', 'Golden Hour Festival', 'Music', '2026-12-12T16:00:00+13:00', 'Pacific/Auckland', 'Silo Park, Auckland', 'A little sunshine. A lot of good music. Join us on the waterfront for an afternoon of live bands, local food, and a sunset worth staying for.', 'photo-1470229722913-7c0e2dbbafd3', ARRAY[]::text[], true, 'published'),
  ('e0000000-0000-4000-8000-000000000002', 'A Taste of Auckland', 'Food & drink', '2026-12-13T12:00:00+13:00', 'Pacific/Auckland', 'Shed 10, Auckland', 'Meet the people behind your favourite flavours. Discover seasonal plates, artisan producers, and delicious new finds from across Auckland.', 'photo-1414235077428-338989a2e8c0', ARRAY[]::text[], false, 'published'),
  ('e0000000-0000-4000-8000-000000000003', 'Jazz After Dark', 'Music', '2026-12-18T19:30:00+13:00', 'Pacific/Auckland', 'The Tuning Fork, Auckland', 'Settle in for an intimate evening of live jazz, soulful improvisation, and good company at The Tuning Fork.', 'photo-1511192336575-5a79af67a629', ARRAY[]::text[], false, 'published'),
  ('e0000000-0000-4000-8000-000000000004', 'The Art of Slowing Down', 'Arts & culture', '2026-12-19T10:00:00+13:00', 'Pacific/Auckland', 'Studio One, Auckland', 'Take a creative pause with a relaxed, guided art workshop. All materials are included, and every level of experience is welcome.', 'photo-1579783902614-a3fb3927b6a5', ARRAY[]::text[], false, 'published'),
  ('e0000000-0000-4000-8000-000000000005', 'Out of Office: Trail Day', 'Outdoors', '2026-12-20T09:00:00+13:00', 'Pacific/Auckland', 'Waitākere Ranges, Auckland', 'Trade your screen for green. Enjoy a social guided walk, fresh air, and new connections. Bring comfortable shoes and water.', 'photo-1464822759023-fed622ff2c3b', ARRAY[]::text[], false, 'published'),
  ('e0000000-0000-4000-8000-000000000006', 'The Friday Night Laugh', 'Comedy', '2026-12-18T20:00:00+13:00', 'Pacific/Auckland', 'The Classic, Auckland', 'Start your weekend with a line-up of local comedians and fresh stand-up sets in an intimate comedy club.', 'photo-1516280440614-37939bbacd81', ARRAY[]::text[], false, 'published'),
  ('e0000000-0000-4000-8000-000000000007', 'London Winter Jazz', 'Music', '2026-12-12T19:00:00+00:00', 'Europe/London', 'Riverside Sessions, London', 'A fictional preview event: enjoy an evening of live jazz and winter warmth by the Thames.', 'photo-1511192336575-5a79af67a629', ARRAY[]::text[], false, 'published')
ON CONFLICT ("id") DO NOTHING
RETURNING "id"
), seeded_pools AS (
  INSERT INTO "inventory_pools" ("event_id", "name", "allocation_type", "capacity")
  SELECT "id", 'General admission', 'unallocated', 10 FROM seeded_events
  RETURNING "id"
), seeded_types AS (
INSERT INTO "ticket_types" ("inventory_pool_id", "name", "price_cents", "currency", "sales_open_at")
SELECT "id", 'Adult', 2500, 'NZD', '2026-11-01T00:00:00Z'::timestamptz
FROM seeded_pools
RETURNING "id"
)
INSERT INTO "tickets" ("inventory_pool_id")
SELECT p."id" FROM seeded_pools p CROSS JOIN generate_series(1, 10);
    `);
    await queryRunner.query(`
INSERT INTO "users" ("email", "first_name", "last_name", "hashed_password")
VALUES
  ('alice@example.com', 'Alice', 'Test', encode(convert_to('demo-password-123', 'UTF8'), 'base64')),
  ('bob@example.com', 'Bob', 'Test', encode(convert_to('demo-password-123', 'UTF8'), 'base64')),
  ('sam@example.com', 'Sam', 'Test', encode(convert_to('demo-password-123', 'UTF8'), 'base64'))
ON CONFLICT ("email") DO NOTHING;
    `);
  }

  async down(): Promise<void> {
    // Existing fixture IDs/emails may have predated this migration and may now
    // have reservations. We cannot safely identify data owned by this migration.
    throw new Error(
      "The test seed migration cannot be automatically reverted. Reset a disposable test database to remove its data.",
    );
  }
}
