"use client";

import { useUserId } from "@/lib/use-user-id";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import TicketOptions from "./TicketOptions";
import type { EventResponse } from "@/lib/events";
import {
  confirmReservation,
  createReservation,
  formatCountdown,
  reservationSecondsRemaining,
  type CreatedReservationResponse,
} from "@/lib/reservations";
import { getSessionUserId } from "@/lib/user-session";
import {
  clearCheckout,
  loadCheckout,
  saveCheckout,
} from "@/lib/reservation-storage";
import {
  changeQuantity,
  formatPrice,
  selectionSummary,
  toCreateReservationDto,
  type TicketQuantities,
} from "./ticket-selection";

const subscribeToHydration = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;
const expiryMessage =
  "Your reservation has expired. Your selections have been reset. Please select tickets again to check availability.";

export default function TicketSelection({ event }: { event: EventResponse }) {
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientSnapshot,
    getServerSnapshot,
  );
  const userId = useUserId();
  if (!hydrated)
    return <Typography role="status">Loading your checkout…</Typography>;
  return (
    <TicketCheckout
      key={JSON.stringify([event.id, userId])}
      event={event}
      userId={userId}
    />
  );
}

function TicketCheckout({
  event,
  userId,
}: {
  event: EventResponse;
  userId: string | null;
}) {
  const [restored] = useState(() => loadCheckout(event, userId, Date.now()));
  const [quantities, setQuantities] = useState<TicketQuantities>(
    restored.checkout?.quantities ?? {},
  );
  const [reservation, setReservation] = useState<
    CreatedReservationResponse["reservation"] | null
  >(restored.checkout?.reservation ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(restored.expired ? expiryMessage : "");
  const [storageWarning, setStorageWarning] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmationError, setConfirmationError] = useState("");
  const confirmationInFlight = useRef(false);
  const submissionInFlight = useRef(false);
  const reservationAttempt = useRef<{ selection: string; key: string } | null>(
    null,
  );
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (confirmed) return;
    function tick() {
      const time = Date.now();
      setNow(time);
      if (
        !confirmationInFlight.current &&
        reservation &&
        reservationSecondsRemaining(reservation.expiresAt, time) === 0
      ) {
        clearCheckout(reservation.eventId, reservation.userId, reservation.id);
        setReservation(null);
        setQuantities({});
        setConfirmationError("");
        setStorageWarning(false);
        setError(expiryMessage);
      }
    }
    const timer = window.setInterval(tick, reservation ? 1_000 : 30_000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [reservation, confirmed]);

  useEffect(() => {
    if (reservation || error || confirmed) stepHeading.current?.focus();
  }, [reservation, error, confirmed]);

  const pools = event.inventoryPools ?? [];
  const { lines, totals, count } = selectionSummary(pools, quantities);
  const dateFormat = new Intl.DateTimeFormat("en-NZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: event.timeZone,
  });
  const eventStarted = new Date(event.startsAt).getTime() <= now;
  const secondsRemaining = reservation
    ? reservationSecondsRemaining(reservation.expiresAt, now)
    : 0;

  async function continueToReview() {
    if (submissionInFlight.current || reservation || !count) return;
    submissionInFlight.current = true;
    setSubmitting(true);
    setError("");
    try {
      if (!getSessionUserId())
        throw new Error("Please log in to reserve tickets.");
      if (Date.parse(event.startsAt) <= Date.now())
        throw new Error("This event has started. Ticket selection is closed.");
      const payload = toCreateReservationDto(pools, quantities);
      const selection = JSON.stringify(payload);
      if (reservationAttempt.current?.selection !== selection) {
        reservationAttempt.current = { selection, key: crypto.randomUUID() };
      }
      const result = await createReservation(
        event.id,
        payload,
        reservationAttempt.current.key,
      );
      reservationAttempt.current = null;
      const time = Date.now();
      if (
        reservationSecondsRemaining(result.reservation.expiresAt, time) === 0
      ) {
        throw new Error(
          "Your reservation has already expired. Please select tickets again.",
        );
      }
      setNow(time);
      setStorageWarning(
        !saveCheckout({ reservation: result.reservation, quantities }),
      );
      setReservation(result.reservation);
    } catch (cause) {
      setQuantities({});
      setError(
        `${cause instanceof Error ? cause.message : "We couldn’t reserve your tickets. Please try again."} Your selections have been reset.`,
      );
    } finally {
      submissionInFlight.current = false;
      setSubmitting(false);
    }
  }

  async function payNow() {
    if (
      !reservation ||
      confirmed ||
      confirmationInFlight.current ||
      userId !== reservation.userId
    )
      return;
    if (reservationSecondsRemaining(reservation.expiresAt, Date.now()) === 0)
      return;
    confirmationInFlight.current = true;
    setConfirming(true);
    setConfirmationError("");
    try {
      await confirmReservation(event.id, reservation.id);
      clearCheckout(event.id, reservation.userId, reservation.id);
      setConfirmed(true);
    } catch (cause) {
      setConfirmationError(
        cause instanceof Error
          ? cause.message
          : "We couldn’t confirm your booking. Please try again.",
      );
    } finally {
      confirmationInFlight.current = false;
      setConfirming(false);
    }
  }

  if (confirmed && reservation)
    return (
      <Paper
        component="section"
        aria-labelledby="booking-success-heading"
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3 } }}
      >
        <Typography
          ref={stepHeading}
          tabIndex={-1}
          id="booking-success-heading"
          component="h2"
          variant="h5"
          sx={{ mb: 2, fontWeight: 700 }}
        >
          Successfully booked!
        </Typography>
        <Alert severity="success" role="status">
          Your booking for {event.title} is confirmed.
        </Alert>
        <Typography sx={{ mt: 2 }}>
          {count} {count === 1 ? "ticket" : "tickets"} booked ·{" "}
          {dateFormat.format(new Date(event.startsAt))} · {event.venue}
        </Typography>
        <Typography variant="body2" sx={{ mt: 2, overflowWrap: "anywhere" }}>
          Booking reference: {reservation.id}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Simulated payment — no charge has been made.
        </Typography>
        <Button
          component={Link}
          href="/my-tickets"
          variant="contained"
          sx={{ mt: 3 }}
        >
          View my tickets
        </Button>
      </Paper>
    );

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "minmax(0, 2fr) minmax(0, 1fr)" },
        gap: 3,
        alignItems: "start",
      }}
    >
      <Stack spacing={3}>
        <Paper
          component="section"
          aria-labelledby="event-summary-heading"
          variant="outlined"
          sx={{ p: { xs: 2, sm: 3 } }}
        >
          <Stack direction={{ xs: "column", sm: "row" }} spacing={3}>
            {event.image && (
              <Box
                role="img"
                aria-label={event.title}
                sx={{
                  width: { xs: "100%", sm: 160 },
                  height: 130,
                  flexShrink: 0,
                  borderRadius: 2,
                  backgroundColor: "action.hover",
                  backgroundImage: `url(${event.image})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              />
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="overline" color="primary">
                {event.category}
              </Typography>
              <Typography
                id="event-summary-heading"
                component="h2"
                variant="h5"
                sx={{ fontWeight: 700, overflowWrap: "anywhere", mb: 1 }}
              >
                {event.title}
              </Typography>
              <Typography>
                {dateFormat.format(new Date(event.startsAt))}
              </Typography>
              <Typography color="text.secondary">{event.venue}</Typography>
              <Typography variant="caption" color="text.secondary">
                Times shown in {event.timeZone}
              </Typography>
            </Box>
          </Stack>
        </Paper>

        {reservation ? (
          <Paper
            component="section"
            aria-labelledby="reservation-review-heading"
            variant="outlined"
            sx={{ p: { xs: 2, sm: 3 } }}
          >
            <Typography
              ref={stepHeading}
              tabIndex={-1}
              id="reservation-review-heading"
              component="h2"
              variant="h5"
              sx={{ fontWeight: 700 }}
            >
              Final review
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
              Your tickets are temporarily reserved. Review your order before
              payment.
            </Typography>
            {storageWarning && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Your tickets are reserved, but this browser couldn’t save your
                checkout. Keep this page open; refreshing may lose this review.
              </Alert>
            )}
            <Alert
              severity={secondsRemaining <= 60 ? "warning" : "success"}
              icon={false}
              role="status"
            >
              <Typography component="span">Tickets held for </Typography>
              <Typography
                component="strong"
                role="timer"
                aria-label="Reservation time remaining"
                aria-live="off"
                sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}
              >
                {formatCountdown(secondsRemaining)}
              </Typography>
            </Alert>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Your hold expires at{" "}
              {dateFormat.format(new Date(reservation.expiresAt))}. If it
              expires, you’ll need to select tickets again.
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 2, overflowWrap: "anywhere" }}
            >
              Reservation reference: {reservation.id}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Ticket prices below are estimates. The final amount and any fees
              must be confirmed at payment.
            </Typography>
          </Paper>
        ) : (
          <Paper
            component="section"
            aria-labelledby="ticket-selection-heading"
            aria-busy={submitting}
            variant="outlined"
            sx={{ p: { xs: 2, sm: 3 } }}
          >
            <Typography
              ref={stepHeading}
              tabIndex={-1}
              id="ticket-selection-heading"
              component="h2"
              variant="h6"
            >
              Choose your tickets
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
              Select your ticket types and quantities, then continue to reserve
              them.
            </Typography>
            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}
            <TicketOptions
              event={event}
              quantities={quantities}
              now={now}
              busy={submitting}
              onQuantityChange={(pool, ticketId, change) =>
                setQuantities((current) =>
                  changeQuantity(pool, current, ticketId, change),
                )
              }
            />
          </Paper>
        )}
      </Stack>

      <Paper
        component="aside"
        aria-labelledby="order-summary-heading"
        variant="outlined"
        sx={{ p: 3, position: { md: "sticky" }, top: { md: 24 } }}
      >
        <Typography
          id="order-summary-heading"
          component="h2"
          variant="h6"
          sx={{ mb: 2 }}
        >
          Order summary
        </Typography>
        {lines.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 3 }}>
            No tickets selected. Choose a quantity to get started.
          </Typography>
        ) : (
          <Stack spacing={2}>
            {lines.map((line) => (
              <Stack
                key={line.id}
                direction="row"
                spacing={2}
                sx={{ justifyContent: "space-between", alignItems: "start" }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ overflowWrap: "anywhere" }}>
                    {line.quantity} × {line.name}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ overflowWrap: "anywhere" }}
                  >
                    {line.groupName}
                  </Typography>
                </Box>
                <Typography sx={{ whiteSpace: "nowrap" }}>
                  {formatPrice(line.totalCents, line.currency)}
                </Typography>
              </Stack>
            ))}
            {!reservation && (
              <Button
                size="small"
                color="inherit"
                disabled={submitting}
                onClick={() => setQuantities({})}
                sx={{ alignSelf: "start" }}
              >
                Clear selection
              </Button>
            )}
          </Stack>
        )}
        <Divider sx={{ my: 2 }} />
        <Box aria-live="polite" aria-atomic="true">
          <Stack
            direction="row"
            spacing={2}
            sx={{ justifyContent: "space-between", mb: 1 }}
          >
            <Typography sx={{ fontWeight: 700 }}>Ticket subtotal</Typography>
            <Box sx={{ textAlign: "right" }}>
              {totals.size ? (
                [...totals].map(([currency, cents]) => (
                  <Typography key={currency} sx={{ fontWeight: 700 }}>
                    {formatPrice(cents, currency)}
                  </Typography>
                ))
              ) : (
                <Typography>—</Typography>
              )}
            </Box>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {count} {count === 1 ? "ticket" : "tickets"}{" "}
            {reservation ? "reserved" : "selected"}
          </Typography>
        </Box>
        {reservation ? (
          <>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 2, mb: 3 }}
            >
              Confirm your booking with a simulated payment. No charge will be
              made.
            </Typography>
            <Button
              variant="contained"
              fullWidth
              disabled={
                confirming ||
                secondsRemaining === 0 ||
                userId !== reservation.userId
              }
              onClick={payNow}
            >
              {confirming ? "Confirming booking…" : "Pay now"}
            </Button>
            {confirmationError && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {confirmationError}
              </Alert>
            )}
            {userId !== reservation.userId && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Log in with the account that reserved these tickets to continue.
              </Alert>
            )}
          </>
        ) : (
          <>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 2, mb: 3 }}
            >
              Continue to check availability and temporarily reserve your
              tickets. Your selection alone does not reserve tickets.
            </Typography>
            <Button
              variant="contained"
              fullWidth
              disabled={submitting || count === 0 || eventStarted || !userId}
              onClick={continueToReview}
              aria-describedby={!userId ? "reservation-login-note" : undefined}
            >
              {submitting ? "Reserving tickets…" : "Continue"}
            </Button>
            {!userId && (
              <Typography
                id="reservation-login-note"
                variant="body2"
                color="text.secondary"
                sx={{ mt: 2, textAlign: "center" }}
              >
                Log in or sign up above to reserve tickets.
              </Typography>
            )}
          </>
        )}
      </Paper>
    </Box>
  );
}
