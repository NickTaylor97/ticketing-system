import type { CreateEventRequest } from "@/lib/events";

export type EventDetailsForm = Omit<CreateEventRequest, "inventoryPools">;

export interface TicketRow {
  key: number;
  name: string;
  price: string;
  salesOpenAtLocal: string;
}

export interface InventoryPoolForm {
  key: number;
  name: string;
  allocationType: "unallocated" | "allocated";
  capacity: string;
  ticketTypes: TicketRow[];
}

export type TicketingErrors = Record<string, string>;

export function newTicketRow(key: number): TicketRow {
  return { key, name: "", price: "", salesOpenAtLocal: "" };
}

export function newInventoryPool(key: number): InventoryPoolForm {
  return {
    key,
    name: "",
    allocationType: "unallocated",
    capacity: "",
    ticketTypes: [{ ...newTicketRow(1), name: "Standard" }],
  };
}

export function totalCapacity(pools: InventoryPoolForm[]) {
  // Reserved seating capacity is unknown until seating plans are supported.
  if (pools.some((pool) => pool.allocationType === "allocated")) return null;
  return pools.reduce((total, pool) => total + (Number(pool.capacity) || 0), 0);
}

export function validateTicketingNames(
  pools: InventoryPoolForm[],
): TicketingErrors {
  const errors: TicketingErrors = {};
  const normalize = (name: string) => name.trim().toLowerCase();
  for (const pool of pools) {
    const name = normalize(pool.name);
    if (!name) errors[`pool-name-${pool.key}`] = "Enter a group name.";
    else if (
      pools.some(
        (other) => other.key !== pool.key && normalize(other.name) === name,
      )
    ) {
      errors[`pool-name-${pool.key}`] =
        "Each ticket group needs a different name.";
    }
    for (const ticket of pool.ticketTypes) {
      const name = normalize(ticket.name);
      const id = `ticket-name-${pool.key}-${ticket.key}`;
      if (!name) errors[id] = "Enter a ticket type name.";
      else if (
        pool.ticketTypes.some(
          (other) => other.key !== ticket.key && normalize(other.name) === name,
        )
      ) {
        errors[id] = "Use a different ticket name within this group.";
      }
    }
  }
  return errors;
}

export function toCreateEventRequest(
  details: EventDetailsForm,
  pools: InventoryPoolForm[],
): CreateEventRequest {
  if (pools.some((pool) => pool.allocationType === "allocated")) {
    throw new Error(
      "Reserved seating requires a seating plan. Switch to general admission to publish this event.",
    );
  }
  if (
    !pools.length ||
    pools.some(
      (pool) =>
        !pool.capacity.trim() ||
        !Number.isInteger(Number(pool.capacity)) ||
        Number(pool.capacity) < 1 ||
        Number(pool.capacity) > 2147483647,
    )
  ) {
    throw new Error("Enter a valid capacity for every inventory pool.");
  }
  return {
    title: details.title.trim(),
    category: details.category.trim(),
    startsAtLocal: details.startsAtLocal,
    timeZone: details.timeZone,
    venue: details.venue.trim(),
    description: details.description.trim(),
    inventoryPools: pools.map((pool) => ({
      name: pool.name.trim(),
      allocationType: pool.allocationType,
      capacity: Number(pool.capacity),
      ticketTypes: pool.ticketTypes.map((ticket) => ({
        name: ticket.name.trim(),
        price: ticket.price,
        salesOpenAtLocal: ticket.salesOpenAtLocal,
      })),
    })),
  };
}
