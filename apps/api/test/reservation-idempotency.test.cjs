const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { test } = require("node:test");
const { createTicketScenario } = require("./support/ticket-scenario.cjs");

test("reservation endpoint deduplicates and rolls back failed claims", async (t) => {
  const scenario = await createTicketScenario(t);
  const { db, fixture, alice } = scenario;
  const reserve = (key = null, quantity = 1, poolId = fixture.poolId) =>
    scenario.requestReservation(alice, {
      idempotencyKey: key,
      quantity,
      inventoryPoolId: poolId,
    });
  assert.equal((await reserve()).status, 400);
  assert.equal((await reserve("invalid")).status, 400);
  const key = randomUUID();
  assert.equal((await reserve(key, 2)).status, 409);
  const failedClaims = await db.query(
    "SELECT count(*) FROM idempotency_requests WHERE event_id = $1",
    [fixture.eventId],
  );
  assert.equal(failedClaims.rows[0].count, "0");
  const results = await Promise.all([reserve(key), reserve(key)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(
    results.find((r) => r.status === 409).body.code,
    "ALREADY_PROCESSED",
  );
  const duplicate = await reserve(key, 1, fixture.poolId.toUpperCase());
  assert.equal(duplicate.body.code, "ALREADY_PROCESSED");
  assert.equal((await reserve(key, 2)).body.code, "IDEMPOTENCY_KEY_REUSED");
  const counts = await db.query(
    "SELECT count(*) FROM reservations WHERE event_id = $1",
    [fixture.eventId],
  );
  assert.equal(counts.rows[0].count, "1");
});
