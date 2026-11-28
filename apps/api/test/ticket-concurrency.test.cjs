const { test } = require("node:test");
const { createTicketScenario } = require("./support/ticket-scenario.cjs");

test(
  "Bob locks the last ticket; Alice cannot buy it",
  { timeout: 30_000 },
  async (t) => {
    // Given a new event with one ticket and buyers Alice and Bob.
    const scenario = await createTicketScenario(t);
    const { alice, bob } = scenario;

    // When Bob reserves the ticket but the transaction is paused
    const bobReservation = await scenario.withReservationPaused(
      bob,
      async () => {
        // Then Alice is rejected while Bob still holds the ticket lock.
        await scenario.verifyTicketIsLocked();
        await scenario.verifyTransactionIsBlocked();
        await scenario.verifyNoCommittedReservations();
        await scenario.verifyTicketHasNoCommittedReservation();
        await scenario.verifyReservationRejected(alice);
      },
    );

    // When Bob's transaction commits and he confirms his reservation.
    await scenario.confirmReservation(bob, bobReservation);

    // Then Alice still cannot buy it, and Bob owns the only sold ticket.
    await scenario.verifyReservationRejected(alice);
    await scenario.verifyReservations([
      { id: bobReservation, userId: bob, status: "confirmed" },
    ]);
    await scenario.verifyTicketOwner(bobReservation);
  },
);

test(
  "Alice can buy the ticket after Bob's reservation expires",
  { timeout: 30_000 },
  async (t) => {
    // Given a separate event whose last ticket is held by Bob.
    const scenario = await createTicketScenario(t);
    const { alice, bob } = scenario;
    const bobReservation = await scenario.reserveTicket(bob);
    await scenario.verifyReservationRejected(alice);
    await scenario.verifyTicketOwner(bobReservation);

    // When Bob's hold expires, he can no longer confirm it.
    await scenario.expireReservation(bobReservation);
    await scenario.verifyConfirmationRejected(
      bob,
      bobReservation,
      "Your reservation has expired.",
    );

    // When Alice retries, she can reserve and confirm the same ticket.
    const aliceReservation = await scenario.reserveTicket(alice);
    await scenario.confirmReservation(alice, aliceReservation);

    // Then Bob cannot confirm, and only Alice owns the ticket.
    await scenario.verifyConfirmationRejected(
      bob,
      bobReservation,
      "Cannot confirm a expired reservation.",
    );
    await scenario.verifyReservations([
      { id: aliceReservation, userId: alice, status: "confirmed" },
      { id: bobReservation, userId: bob, status: "expired" },
    ]);
    await scenario.verifyTicketOwner(aliceReservation);
  },
);
