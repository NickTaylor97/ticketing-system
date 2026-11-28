import { Box, Chip, IconButton, Stack, Typography } from "@mui/material";
import type { EventResponse, InventoryPoolResponse } from "@/lib/events";
import {
  formatPrice,
  groupQuantity,
  type TicketQuantities,
} from "./ticket-selection";

interface Props {
  event: EventResponse;
  quantities: TicketQuantities;
  now: number;
  busy: boolean;
  onQuantityChange: (
    pool: InventoryPoolResponse,
    ticketId: string,
    change: -1 | 1,
  ) => void;
}

export default function TicketOptions({
  event,
  quantities,
  now,
  busy,
  onQuantityChange,
}: Props) {
  const pools = event.inventoryPools ?? [];
  const eventStarted = Date.parse(event.startsAt) <= now;
  const dateFormat = new Intl.DateTimeFormat("en-NZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: event.timeZone,
  });
  return (
    <>
      {eventStarted && (
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          This event has started. Ticket selection is closed.
        </Typography>
      )}
      {pools.length === 0 && (
        <Typography color="text.secondary">
          Ticket options haven’t been announced yet.
        </Typography>
      )}
      <Stack spacing={3}>
        {pools.map((pool) => {
          const selectedCount = groupQuantity(pool, quantities);
          const reserved = pool.allocationType === "allocated";
          return (
            <Box
              key={pool.id}
              component="section"
              aria-labelledby={`pool-${pool.id}`}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.5 }}
              >
                <Typography
                  id={`pool-${pool.id}`}
                  component="h3"
                  variant="subtitle1"
                  sx={{ fontWeight: 700, overflowWrap: "anywhere" }}
                >
                  {pool.name}
                </Typography>
                <Chip
                  variant="outlined"
                  size="small"
                  label={reserved ? "Reserved seating" : "General admission"}
                />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {reserved
                  ? "Seat selection is coming soon."
                  : `Group capacity: ${pool.capacity.toLocaleString("en-NZ")} · Shared across ticket types`}
              </Typography>
              {pool.ticketTypes.length === 0 && (
                <Typography color="text.secondary">
                  No ticket types announced for this group.
                </Typography>
              )}
              <Stack spacing={1.5}>
                {pool.ticketTypes.map((ticket) => {
                  const quantity = quantities[ticket.id] ?? 0;
                  const opensAt = new Date(ticket.salesOpenAt);
                  const scheduled = opensAt.getTime() > now;
                  const priceKnown =
                    Number.isInteger(ticket.priceCents) &&
                    ticket.priceCents >= 0;
                  const disabled =
                    busy ||
                    reserved ||
                    scheduled ||
                    eventStarted ||
                    !priceKnown ||
                    !Number.isFinite(opensAt.getTime());
                  const label = `${pool.name}, ${ticket.name}`;
                  return (
                    <Box
                      key={ticket.id}
                      sx={{
                        border: 1,
                        borderColor: quantity ? "primary.main" : "divider",
                        bgcolor: quantity ? "#fff9f5" : "background.paper",
                        borderRadius: 2,
                        p: 2,
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: 2,
                      }}
                    >
                      <Box sx={{ flex: "1 1 180px", minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontWeight: 600,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {ticket.name}
                        </Typography>
                        <Typography sx={{ mt: 0.5 }}>
                          {priceKnown
                            ? ticket.priceCents === 0
                              ? "Free"
                              : formatPrice(ticket.priceCents, ticket.currency)
                            : "Price unavailable"}
                        </Typography>
                        {Number.isFinite(opensAt.getTime()) && (
                          <Typography variant="caption" color="text.secondary">
                            {scheduled ? "Sales open" : "Sales opened"}{" "}
                            {dateFormat.format(opensAt)}
                          </Typography>
                        )}
                      </Box>
                      <Stack
                        direction="row"
                        spacing={0.5}
                        sx={{ alignItems: "center" }}
                        role="group"
                        aria-label={`Quantity for ${label}`}
                      >
                        <IconButton
                          aria-label={`Remove one ${label} ticket`}
                          disabled={busy || quantity === 0}
                          onClick={() => onQuantityChange(pool, ticket.id, -1)}
                        >
                          −
                        </IconButton>
                        <Typography
                          component="output"
                          aria-label={`${label} quantity`}
                          sx={{
                            width: 40,
                            textAlign: "center",
                            fontWeight: 600,
                          }}
                        >
                          {quantity}
                        </Typography>
                        <IconButton
                          aria-label={`Add one ${label} ticket`}
                          disabled={disabled || selectedCount >= pool.capacity}
                          onClick={() => onQuantityChange(pool, ticket.id, 1)}
                        >
                          +
                        </IconButton>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
              {!reserved &&
                selectedCount > 0 &&
                selectedCount >= pool.capacity && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 1 }}
                  >
                    Your selection has reached this group’s capacity.
                  </Typography>
                )}
            </Box>
          );
        })}
      </Stack>
    </>
  );
}
