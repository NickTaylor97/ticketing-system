const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { Client } = require("pg");

function createDatabaseClient() {
  return new Client(
    process.env.TRANSACTION_TEST_DATABASE_URL || {
      host: "127.0.0.1",
      port: Number(process.env.POSTGRES_PORT || 5432),
      database: "ticketing",
      user: "ticketing",
      password: process.env.POSTGRES_PASSWORD || "ticketing_local_only",
    },
  );
}

async function createTestApp(db) {
  const connection = db.connectionParameters;
  const { databaseOptions } = require("../../dist/db/database-options");
  Object.assign(databaseOptions, {
    host: connection.host,
    port: connection.port,
    username: connection.user,
    password: connection.password,
    database: connection.database,
    ssl: connection.ssl,
    extra: { statement_timeout: 15_000, connectionTimeoutMillis: 5_000 },
  });
  require("@nestjs/common").Logger.overrideLogger(false);
  return require("../../dist/app").createApp();
}

async function findBuyers(db) {
  const { rows: users } = await db.query(
    "SELECT id, email FROM users WHERE email IN ('alice@example.com', 'bob@example.com')",
  );
  assert.equal(
    users.length,
    2,
    "the seed migration must provide Alice and Bob",
  );
  return {
    alice: users.find((user) => user.email === "alice@example.com").id,
    bob: users.find((user) => user.email === "bob@example.com").id,
  };
}

async function createTicketFixture(db) {
  const eventId = randomUUID();
  const poolId = randomUUID();
  const ticketId = randomUUID();
  await db.query(`
    INSERT INTO events (id, name, category, starts_at, venue, description, image, status)
      VALUES ('${eventId}', 'Last ticket test', 'Music', now() + interval '1 day',
              'Test venue', 'Last ticket', '', 'published');
    INSERT INTO inventory_pools (id, event_id, name, capacity)
      VALUES ('${poolId}', '${eventId}', 'General admission', 1);
    INSERT INTO tickets (id, inventory_pool_id) VALUES ('${ticketId}', '${poolId}');
  `);
  return { eventId, poolId, ticketId };
}

async function deleteTicketFixture(db, { eventId, poolId }) {
  await db.query(`
    DELETE FROM idempotency_requests WHERE event_id = '${eventId}';
    DELETE FROM tickets WHERE inventory_pool_id = '${poolId}';
    DELETE FROM reservations WHERE event_id = '${eventId}';
    DELETE FROM events WHERE id = '${eventId}';
  `);
}

async function expireReservation(db, reservationId) {
  // Keep status pending so the application must detect expiry and reclaim it.
  const result = await db.query(
    `UPDATE reservations SET created_at = now() - interval '2 minutes',
      expires_at = now() - interval '1 minute'
     WHERE id = $1 AND status = 'pending'`,
    [reservationId],
  );
  assert.equal(result.rowCount, 1);
}

async function installTransactionPauseTrigger(db, ticketId, blockerProcessId) {
  const trigger = `test_ticket_${ticketId.replaceAll("-", "")}`;
  // Pause the actual transaction after assignment, before COMMIT.
  await db.query(`
    CREATE FUNCTION ${trigger}() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM pg_advisory_xact_lock(${blockerProcessId}, 1);
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER ${trigger} AFTER UPDATE ON tickets FOR EACH ROW
      WHEN (NEW.id = '${ticketId}') EXECUTE FUNCTION ${trigger}();
  `);
  return trigger;
}

async function removeTransactionPauseTrigger(db, trigger) {
  await db.query(`
    DROP TRIGGER IF EXISTS ${trigger} ON tickets;
    DROP FUNCTION IF EXISTS ${trigger}();
  `);
}

module.exports = {
  createDatabaseClient,
  createTestApp,
  findBuyers,
  createTicketFixture,
  deleteTicketFixture,
  expireReservation,
  installTransactionPauseTrigger,
  removeTransactionPauseTrigger,
};
