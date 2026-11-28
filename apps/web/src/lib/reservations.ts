import { apiErrorMessage } from "./api-error.ts";
import { authenticatedFetch } from "./authenticated-fetch.ts";

// Matches the reservations controller's CreateReservationDto and create response.
export interface CreateReservationDto {
  items: { inventoryPoolId: string; quantity: number }[];
}

export interface CreatedReservationResponse {
  reservation: {
    id: string;
    userId: string;
    eventId: string;
    status: "pending";
    expiresAt: string;
  };
  ticketIds: string[];
}

export function reservationSecondsRemaining(expiresAt: string, now: number) {
  return Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 1000));
}

export function formatCountdown(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export async function createReservation(
  eventId: string,
  payload: CreateReservationDto,
  idempotencyKey: string,
): Promise<CreatedReservationResponse> {
  let response: Response;
  try {
    response = await authenticatedFetch(
      `/api/events/${encodeURIComponent(eventId)}/reservations`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(payload),
      },
    );
  } catch {
    throw new Error(
      "We couldn’t confirm your reservation. Check your connection. A hold may have been created; if you have an active reservation, wait for it to expire before trying again.",
    );
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = apiErrorMessage(body);
    if (response.status === 401 || response.status === 403)
      throw new Error("Please log in again to reserve tickets.");
    if (response.status === 409 && detail.startsWith("Not enough tickets")) {
      throw new Error(
        "There aren’t enough tickets available for your selection. Please choose fewer tickets or another ticket group.",
      );
    }
    throw new Error(
      response.status < 500 && detail
        ? detail
        : "We couldn’t reserve your tickets. Please try again shortly.",
    );
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("reservation" in body) ||
    !body.reservation ||
    typeof body.reservation !== "object"
  ) {
    throw new Error(
      "The server returned an unexpected response. A hold may have been created; wait for it to expire before trying again.",
    );
  }
  const reservation = body.reservation;
  if (
    !("id" in reservation) ||
    typeof reservation.id !== "string" ||
    !reservation.id ||
    !("userId" in reservation) ||
    typeof reservation.userId !== "string" ||
    !("eventId" in reservation) ||
    reservation.eventId !== eventId ||
    !("status" in reservation) ||
    reservation.status !== "pending" ||
    !("expiresAt" in reservation) ||
    typeof reservation.expiresAt !== "string" ||
    !Number.isFinite(Date.parse(reservation.expiresAt)) ||
    !("ticketIds" in body) ||
    !Array.isArray(body.ticketIds) ||
    !body.ticketIds.every((id) => typeof id === "string") ||
    body.ticketIds.length !==
      payload.items.reduce((count, item) => count + item.quantity, 0)
  ) {
    throw new Error(
      "The server returned an unexpected response. A hold may have been created; wait for it to expire before trying again.",
    );
  }
  return body as CreatedReservationResponse;
}

export async function confirmReservation(
  eventId: string,
  reservationId: string,
): Promise<void> {
  let response: Response;
  try {
    response = await authenticatedFetch(
      `/api/events/${encodeURIComponent(eventId)}/reservations/${encodeURIComponent(reservationId)}/confirm`,
      { method: "POST" },
    );
  } catch {
    throw new Error(
      "We couldn’t confirm the booking outcome. Check your connection and try again with this reservation.",
    );
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = apiErrorMessage(body);
    throw new Error(
      response.status < 500 && detail
        ? detail
        : "We couldn’t confirm your booking. Please try again.",
    );
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("id" in body) ||
    body.id !== reservationId ||
    !("eventId" in body) ||
    body.eventId !== eventId ||
    !("status" in body) ||
    body.status !== "confirmed"
  ) {
    throw new Error(
      "The server returned an unexpected confirmation. Please try again with this reservation to check the outcome.",
    );
  }
}
