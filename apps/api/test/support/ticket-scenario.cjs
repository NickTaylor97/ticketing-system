const { randomUUID } = require("node:crypto");
const assert = require("node:assert/strict");
const { setTimeout: delay } = require("node:timers/promises");
const {
  createDatabaseClient,
  createTestApp,
  findBuyers,
  createTicketFixture,
  deleteTicketFixture,
  expireReservation,
  installTransactionPauseTrigger,
  removeTransactionPauseTrigger,
} = require("../fixtures/fixtures.cjs");

async function createTicketScenario(t) {
  const db = createDatabaseClient();
  let app, fixture, transactionBlocker, trigger;
  t.after(async () => {
    await transactionBlocker?.end();
    await app?.close();
    try {
      if (trigger) await removeTransactionPauseTrigger(db, trigger);
      if (fixture) await deleteTicketFixture(db, fixture);
    } finally {
      await db.end();
    }
  });

  await db.connect();
  app = await createTestApp(db);
  await app.listen(0, "127.0.0.1");
  const buyers = await findBuyers(db);
  fixture = await createTicketFixture(db);
  const { eventId, poolId, ticketId } = fixture;
  const url = `${await app.getUrl()}/api/events/${eventId}/reservations`;
  const selection = { items: [{ inventoryPoolId: poolId, quantity: 1 }] };

  async function request(path, userId, body, idempotencyKey) {
    const response = await fetch(path, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-user-id": userId,
        ...(idempotencyKey == null
          ? {}
          : { "idempotency-key": idempotencyKey }),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    return { status: response.status, body: await response.json() };
  }

  async function post(path, userId, body, expectedStatus) {
    const result = await request(path, userId, body, randomUUID());
    assert.equal(result.status, expectedStatus, JSON.stringify(result.body));
    return result.body;
  }

  function requestReservation(
    userId,
    {
      idempotencyKey = randomUUID(),
      quantity = 1,
      inventoryPoolId = poolId,
    } = {},
  ) {
    return request(
      url,
      userId,
      { items: [{ inventoryPoolId, quantity }] },
      idempotencyKey,
    );
  }

  async function reserveTicket(userId) {
    const hold = await post(url, userId, selection, 201);
    assert.deepEqual(hold.ticketIds, [ticketId]);
    assert.equal(hold.reservation.userId, userId);
    assert.equal(hold.reservation.status, "pending");
    return hold.reservation.id;
  }

  async function verifyReservationRejected(userId) {
    const result = await post(url, userId, selection, 409);
    assert.equal(
      result.message,
      `Not enough tickets available in pool ${poolId}.`,
    );
  }

  async function confirmReservation(userId, reservationId) {
    const result = await post(
      `${url}/${reservationId}/confirm`,
      userId,
      {},
      200,
    );
    assert.equal(result.id, reservationId);
    assert.equal(result.status, "confirmed");
  }

  async function verifyConfirmationRejected(userId, reservationId, message) {
    const result = await post(
      `${url}/${reservationId}/confirm`,
      userId,
      {},
      409,
    );
    assert.equal(result.message, message);
  }

  async function isTransactionBlocked() {
    const result = await db.query(
      `SELECT pid FROM pg_stat_activity WHERE datname = current_database()
       AND wait_event = 'advisory' AND $1::integer = ANY(pg_blocking_pids(pid))`,
      [transactionBlocker.processID],
    );
    return result.rowCount === 1;
  }

  async function verifyTransactionIsBlocked() {
    assert.ok(
      await isTransactionBlocked(),
      "reservation transaction must still be blocked before commit",
    );
  }

  async function withReservationPaused(userId, verifyWhilePaused) {
    transactionBlocker = createDatabaseClient();
    await transactionBlocker.connect();
    const blockerProcessId = transactionBlocker.processID;
    trigger = await installTransactionPauseTrigger(
      db,
      ticketId,
      blockerProcessId,
    );
    await transactionBlocker.query("SELECT pg_advisory_lock($1, 1)", [
      blockerProcessId,
    ]);
    const reservation = reserveTicket(userId);
    reservation.catch(() => {}); // Observed again after the pause is released.
    try {
      const deadline = Date.now() + 5_000;
      while (!(await isTransactionBlocked())) {
        assert.ok(
          Date.now() < deadline,
          "reservation never reached the pre-commit pause",
        );
        await delay(10);
      }
      await verifyWhilePaused();
    } finally {
      await transactionBlocker.query("SELECT pg_advisory_unlock($1, 1)", [
        blockerProcessId,
      ]);
      await Promise.allSettled([reservation]);
    }
    return reservation;
  }

  async function verifyTicketIsLocked() {
    await assert.rejects(
      db.query("SELECT id FROM tickets WHERE id = $1 FOR UPDATE NOWAIT", [
        ticketId,
      ]),
      { code: "55P03" },
      "an independent connection must observe the ticket row lock",
    );
  }

  async function verifyNoCommittedReservations() {
    const result = await db.query(
      "SELECT id FROM reservations WHERE event_id = $1",
      [eventId],
    );
    assert.equal(
      result.rowCount,
      0,
      "uncommitted reservations must be invisible",
    );
  }

  async function verifyReservations(expected) {
    const result = await db.query(
      `SELECT id, user_id AS "userId", status FROM reservations
       WHERE event_id = $1 ORDER BY status, id`,
      [eventId],
    );
    assert.deepEqual(result.rows, expected);
  }

  async function verifyTicketOwner(reservationId) {
    const result = await db.query(
      "SELECT id, reservation_id FROM tickets WHERE inventory_pool_id = $1",
      [poolId],
    );
    assert.deepEqual(result.rows, [
      { id: ticketId, reservation_id: reservationId },
    ]);
  }

  return {
    ...buyers,
    db,
    fixture,
    requestReservation,
    reserveTicket,
    confirmReservation,
    expireReservation: (reservationId) => expireReservation(db, reservationId),
    withReservationPaused,
    verifyReservationRejected,
    verifyConfirmationRejected,
    verifyTransactionIsBlocked,
    verifyTicketIsLocked,
    verifyNoCommittedReservations,
    verifyTicketHasNoCommittedReservation: () => verifyTicketOwner(null),
    verifyReservations,
    verifyTicketOwner,
  };
}

module.exports = { createTicketScenario };
