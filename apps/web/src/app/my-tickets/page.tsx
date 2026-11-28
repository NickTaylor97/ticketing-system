"use client";

import { useUserId } from "@/lib/use-user-id";
import { useAsyncData } from "@/lib/use-async-data";

import { useState } from "react";
import Link from "next/link";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import AppHeader from "@/app/components/AppHeader";
import {
  getMyTickets,
  groupTicketsByEvent,
  type MyTicket,
} from "@/lib/my-tickets";

function eventDate(event: MyTicket["event"]) {
  return new Intl.DateTimeFormat("en-NZ", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: event.timeZone,
  }).format(new Date(event.startsAt));
}

function TicketDetails({
  ticket,
  onClose,
}: {
  ticket: MyTicket | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={Boolean(ticket)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="my-ticket-title"
    >
      <DialogTitle id="my-ticket-title">Your ticket</DialogTitle>
      <DialogContent dividers>
        {ticket && (
          <Stack spacing={2}>
            <Chip
              label={
                ticket.event.status === "cancelled"
                  ? "Event cancelled"
                  : "Booking confirmed"
              }
              color={ticket.event.status === "cancelled" ? "error" : "success"}
              sx={{ alignSelf: "flex-start" }}
            />
            <Typography variant="h5" component="h2">
              {ticket.event.name}
            </Typography>
            <Typography>
              {eventDate(ticket.event)}
              <br />
              <Typography
                component="span"
                variant="caption"
                color="text.secondary"
              >
                {ticket.event.timeZone}
              </Typography>
            </Typography>
            <Typography>{ticket.event.venue}</Typography>
            <Divider />
            <Box
              component="dl"
              sx={{
                m: 0,
                "& dt": { color: "text.secondary", fontSize: 12, mt: 2 },
                "& dd": { m: 0, overflowWrap: "anywhere" },
              }}
            >
              <dt>Ticket type</dt>
              <dd>{ticket.ticketType ?? ticket.inventoryPool.name}</dd>
              <dt>Ticket group</dt>
              <dd>{ticket.inventoryPool.name}</dd>
              <dt>Seating</dt>
              <dd>
                {ticket.inventoryPool.allocationType === "unallocated"
                  ? "General admission · no assigned seat"
                  : "Allocated seating · seat details unavailable"}
              </dd>
              <dt>Ticket ID</dt>
              <dd>{ticket.id}</dd>
              <dt>Booking reference</dt>
              <dd>{ticket.reservationId}</dd>
            </Box>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

function TicketCollection() {
  const { data, status: state, error, reload } = useAsyncData(getMyTickets);
  const tickets = data ?? [];
  const [selected, setSelected] = useState<MyTicket | null>(null);
  const [now] = useState(() => Date.now());

  if (state === "loading")
    return (
      <Stack spacing={2} role="status" aria-label="Loading your tickets">
        <Typography color="text.secondary">Loading your tickets…</Typography>
        <Skeleton variant="rounded" height={160} />
        <Skeleton variant="rounded" height={160} />
      </Stack>
    );
  if (state === "error")
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" onClick={() => reload()}>
            Try again
          </Button>
        }
      >
        {error}
      </Alert>
    );
  if (!tickets.length)
    return (
      <Paper
        variant="outlined"
        sx={{ p: { xs: 3, md: 6 }, textAlign: "center" }}
      >
        <Typography variant="h5" component="h2">
          Your next good time is waiting
        </Typography>
        <Typography color="text.secondary" sx={{ my: 2 }}>
          Your tickets will appear here after you confirm a booking.
        </Typography>
        <Button component={Link} href="/" variant="contained">
          Explore events
        </Button>
      </Paper>
    );

  const groups = groupTicketsByEvent(tickets);
  const sections = [
    {
      title: "Upcoming events",
      groups: groups.filter(
        (group) =>
          Date.parse(group.event.startsAt) > now &&
          group.event.status !== "cancelled",
      ),
    },
    {
      title: "Past and cancelled events",
      groups: groups.filter(
        (group) =>
          Date.parse(group.event.startsAt) <= now ||
          group.event.status === "cancelled",
      ),
    },
  ];

  return (
    <>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"} across{" "}
        {groups.length} {groups.length === 1 ? "event" : "events"}
      </Typography>
      {sections
        .filter((section) => section.groups.length)
        .map((section) => (
          <Box component="section" key={section.title} sx={{ mb: 4 }}>
            <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
              {section.title}
            </Typography>
            {section.groups.map(({ event, tickets: eventTickets }) => (
              <Accordion
                key={event.id}
                defaultExpanded
                disableGutters
                sx={{
                  mb: 2,
                  border: "1px solid",
                  borderColor: "divider",
                  boxShadow: "none",
                  "&:before": { display: "none" },
                }}
              >
                <AccordionSummary
                  expandIcon={<span aria-hidden="true">⌄</span>}
                >
                  <Stack spacing={1} sx={{ width: "100%", py: 1, pr: 2 }}>
                    <Stack
                      direction="row"
                      useFlexGap
                      spacing={1}
                      sx={{ alignItems: "center", flexWrap: "wrap" }}
                    >
                      <Typography variant="h6" component="h3">
                        {event.name}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${eventTickets.length} ${eventTickets.length === 1 ? "ticket" : "tickets"}`}
                      />
                      {event.status === "cancelled" && (
                        <Chip size="small" label="Cancelled" color="error" />
                      )}
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {eventDate(event)} · {event.timeZone}
                    </Typography>
                    <Typography variant="body2">{event.venue}</Typography>
                  </Stack>
                </AccordionSummary>
                <AccordionDetails>
                  <Stack spacing={1}>
                    {eventTickets.map((ticket, index) => (
                      <Box
                        key={ticket.id}
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          bgcolor: "background.default",
                          display: "flex",
                          gap: 2,
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 600 }}>
                            Ticket {index + 1} ·{" "}
                            {ticket.ticketType ?? ticket.inventoryPool.name}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ overflowWrap: "anywhere" }}
                          >
                            {ticket.id}
                          </Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          onClick={() => setSelected(ticket)}
                          aria-label={`View ticket ${index + 1} for ${event.name}`}
                        >
                          View ticket
                        </Button>
                      </Box>
                    ))}
                  </Stack>
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        ))}
      <TicketDetails ticket={selected} onClose={() => setSelected(null)} />
    </>
  );
}

export default function MyTicketsPage() {
  const userId = useUserId();
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
      <AppHeader />
      <Box component="main">
        <Button component={Link} href="/" color="inherit" sx={{ mb: 2 }}>
          ← Back to events
        </Button>
        <Typography component="h1" variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
          My tickets
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          All your confirmed tickets, organised by event.
        </Typography>
        {userId ? (
          <TicketCollection key={userId} />
        ) : (
          <Alert severity="info">
            Log in using the button above to view your tickets.
          </Alert>
        )}
      </Box>
    </Container>
  );
}
