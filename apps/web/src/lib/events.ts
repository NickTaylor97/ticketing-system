import { apiErrorMessage } from "./api-error.ts";
import { authenticatedFetch } from "./authenticated-fetch.ts";

// HTTP response contract; keep aligned with the API's EventResponseDto.
export interface EventResponse {
  id: string;
  title: string;
  category: string;
  startsAt: string;
  timeZone: string;
  venue: string;
  description: string;
  image: string;
  tag: string[];
  featured: boolean;
  inventoryPools: InventoryPoolResponse[];
}

export interface TicketTypeResponse {
  id: string;
  name: string;
  priceCents: number;
  currency: string;
  salesOpenAt: string;
}

export interface InventoryPoolResponse {
  id: string;
  name: string;
  allocationType: "unallocated" | "allocated";
  capacity: number;
  ticketTypes: TicketTypeResponse[];
}

export function presentEvent(event: EventResponse) {
  const startsAt = new Date(event.startsAt);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", {
      ...options,
      timeZone: event.timeZone,
    }).format(startsAt);

  return {
    ...event,
    year: format({ year: "numeric" }),
    date: `${format({ weekday: "short", month: "short", day: "numeric" }).toUpperCase()} · ${format({ hour: "numeric", minute: "2-digit", hour12: true })}`,
    featureDate: format({ month: "long", day: "numeric" }).toUpperCase(),
  };
}

export type EventSummary = ReturnType<typeof presentEvent>;

export interface CreateEventRequest {
  title: string;
  category: string;
  startsAtLocal: string;
  timeZone: string;
  venue: string;
  description: string;
  inventoryPools: {
    name: string;
    allocationType: "unallocated" | "allocated";
    capacity: number;
    ticketTypes: {
      name: string;
      price: string;
      salesOpenAtLocal: string;
    }[];
  }[];
}

export interface CreatedEventResponse extends EventResponse {
  status: string;
}

export async function createEvent(
  payload: CreateEventRequest,
): Promise<CreatedEventResponse> {
  let response: Response;
  try {
    response = await authenticatedFetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "Could not confirm whether the event was published. Check your connection before trying again.",
    );
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      apiErrorMessage(body, "Could not publish the event. Please try again."),
    );
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("id" in body) ||
    typeof body.id !== "string" ||
    !("status" in body) ||
    body.status !== "published"
  ) {
    throw new Error(
      "The server returned an unexpected response. The event may have been published; check before trying again.",
    );
  }
  return body as CreatedEventResponse;
}

export const eventCategories = [
  "Music",
  "Arts & culture",
  "Food & drink",
  "Comedy",
  "Outdoors",
];

export async function getEvents(
  signal?: AbortSignal,
): Promise<EventResponse[]> {
  const response = await authenticatedFetch("/api/events", { signal });
  if (!response.ok) throw new Error("Could not load events.");
  return response.json();
}
