import { authenticatedFetch } from "./authenticated-fetch.ts";

export interface MyTicket {
  id: string;
  reservationId: string;
  event: {
    id: string;
    name: string;
    startsAt: string;
    timeZone: string;
    venue: string;
    status: "draft" | "published" | "cancelled";
  };
  inventoryPool: { name: string; allocationType: "unallocated" | "allocated" };
  ticketType: string | null;
}

function isTicket(value: unknown): value is MyTicket {
  if (!value || typeof value !== "object") return false;
  const ticket = value as Partial<MyTicket>;
  return (
    typeof ticket.id === "string" &&
    typeof ticket.reservationId === "string" &&
    !!ticket.event &&
    typeof ticket.event.id === "string" &&
    typeof ticket.event.name === "string" &&
    typeof ticket.event.startsAt === "string" &&
    Number.isFinite(Date.parse(ticket.event.startsAt)) &&
    typeof ticket.event.timeZone === "string" &&
    typeof ticket.event.venue === "string" &&
    ["draft", "published", "cancelled"].includes(ticket.event.status) &&
    !!ticket.inventoryPool &&
    typeof ticket.inventoryPool.name === "string" &&
    ["unallocated", "allocated"].includes(
      ticket.inventoryPool.allocationType,
    ) &&
    (ticket.ticketType === null || typeof ticket.ticketType === "string")
  );
}

export async function getMyTickets(signal?: AbortSignal): Promise<MyTicket[]> {
  const response = await authenticatedFetch("/api/tickets/mine", {
    signal,
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 403)
    throw new Error("Please log in again to view your tickets.");
  if (!response.ok)
    throw new Error("We couldn’t load your tickets. Please try again.");
  const body: unknown = await response.json();
  if (
    !body ||
    typeof body !== "object" ||
    !("tickets" in body) ||
    !Array.isArray(body.tickets) ||
    !body.tickets.every(isTicket)
  ) {
    throw new Error("The server returned an unexpected tickets response.");
  }
  return body.tickets;
}

export function groupTicketsByEvent(tickets: MyTicket[]) {
  const groups = new Map<
    string,
    { event: MyTicket["event"]; tickets: MyTicket[] }
  >();
  for (const ticket of tickets) {
    let group = groups.get(ticket.event.id);
    if (!group) {
      group = { event: ticket.event, tickets: [] };
      groups.set(ticket.event.id, group);
    }
    group.tickets.push(ticket);
  }
  return [...groups.values()].sort(
    (a, b) => Date.parse(a.event.startsAt) - Date.parse(b.event.startsAt),
  );
}
