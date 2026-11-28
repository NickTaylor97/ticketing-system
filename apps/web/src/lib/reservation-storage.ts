import type { EventResponse } from "./events.ts";
import type { CreatedReservationResponse } from "./reservations.ts";

export interface SavedCheckout {
  reservation: CreatedReservationResponse["reservation"];
  quantities: Record<string, number>;
}

function storageKey(eventId: string, userId: string) {
  return `gather:checkout:v1:${encodeURIComponent(userId)}:${encodeURIComponent(eventId)}`;
}

// Temporary client cache until GET reservations can restore authoritative state.
export function saveCheckout(checkout: SavedCheckout): boolean {
  try {
    const { eventId, userId } = checkout.reservation;
    window.localStorage.setItem(
      storageKey(eventId, userId),
      JSON.stringify(checkout),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearCheckout(
  eventId: string,
  userId: string,
  reservationId?: string,
) {
  try {
    const key = storageKey(eventId, userId);
    if (reservationId) {
      const current = JSON.parse(window.localStorage.getItem(key) ?? "null");
      // An older tab must not remove a newer hold.
      if (current?.reservation?.id !== reservationId) return;
    }
    window.localStorage.removeItem(key);
  } catch {
    // Storage can be disabled; expiry must still work in memory.
  }
}

export function loadCheckout(
  event: EventResponse,
  userId: string | null,
  now: number,
): { checkout: SavedCheckout | null; expired: boolean } {
  const empty = { checkout: null, expired: false };
  if (!userId) return empty;
  try {
    const raw = window.localStorage.getItem(storageKey(event.id, userId));
    if (!raw) return empty;
    const saved = JSON.parse(raw);
    const reservation = saved?.reservation;
    const quantities = saved?.quantities;
    const ticketIds = new Set(
      event.inventoryPools
        .filter((pool) => pool.allocationType === "unallocated")
        .flatMap((pool) => pool.ticketTypes.map((ticket) => ticket.id)),
    );
    if (
      !reservation ||
      typeof reservation.id !== "string" ||
      !reservation.id ||
      reservation.eventId !== event.id ||
      reservation.userId !== userId ||
      reservation.status !== "pending" ||
      typeof reservation.expiresAt !== "string" ||
      !Number.isFinite(Date.parse(reservation.expiresAt)) ||
      !quantities ||
      typeof quantities !== "object" ||
      Array.isArray(quantities) ||
      !Object.entries(quantities).every(
        ([id, quantity]) =>
          ticketIds.has(id) &&
          typeof quantity === "number" &&
          Number.isInteger(quantity) &&
          quantity >= 0 &&
          quantity <= 2147483647,
      ) ||
      !Object.values(quantities).some(
        (quantity) => typeof quantity === "number" && quantity > 0,
      )
    ) {
      clearCheckout(event.id, userId);
      return empty;
    }
    if (Date.parse(reservation.expiresAt) <= now) {
      clearCheckout(event.id, userId, reservation.id);
      return { checkout: null, expired: true };
    }
    return { checkout: saved as SavedCheckout, expired: false };
  } catch {
    clearCheckout(event.id, userId);
    return empty;
  }
}
