import type { InventoryPoolResponse } from "@/lib/events";
import type { CreateReservationDto } from "@/lib/reservations";

export type TicketQuantities = Record<string, number>;

export function toCreateReservationDto(
  pools: InventoryPoolResponse[],
  quantities: TicketQuantities,
): CreateReservationDto {
  return {
    items: pools.flatMap((pool) => {
      const quantity = groupQuantity(pool, quantities);
      return quantity > 0 && pool.allocationType === "unallocated"
        ? [{ inventoryPoolId: pool.id, quantity }]
        : [];
    }),
  };
}

export function groupQuantity(
  pool: InventoryPoolResponse,
  quantities: TicketQuantities,
) {
  return pool.ticketTypes.reduce(
    (total, ticket) => total + (quantities[ticket.id] ?? 0),
    0,
  );
}

export function changeQuantity(
  pool: InventoryPoolResponse,
  quantities: TicketQuantities,
  ticketId: string,
  change: -1 | 1,
): TicketQuantities {
  if (!pool.ticketTypes.some((ticket) => ticket.id === ticketId))
    return quantities;
  const current = quantities[ticketId] ?? 0;
  if (change === -1 && current === 0) return quantities;
  if (change === 1 && groupQuantity(pool, quantities) >= pool.capacity)
    return quantities;
  return { ...quantities, [ticketId]: current + change };
}

export function selectionSummary(
  pools: InventoryPoolResponse[],
  quantities: TicketQuantities,
) {
  const lines = pools.flatMap((pool) =>
    pool.ticketTypes.flatMap((ticket) => {
      const quantity = quantities[ticket.id] ?? 0;
      return quantity > 0
        ? [
            {
              ...ticket,
              groupName: pool.name,
              quantity,
              totalCents: ticket.priceCents * quantity,
            },
          ]
        : [];
    }),
  );
  const totals = new Map<string, number>();
  for (const line of lines)
    totals.set(
      line.currency,
      (totals.get(line.currency) ?? 0) + line.totalCents,
    );
  return {
    lines,
    totals,
    count: lines.reduce((total, line) => total + line.quantity, 0),
  };
}

export function formatPrice(priceCents: number, currency: string) {
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(priceCents / 100);
}
