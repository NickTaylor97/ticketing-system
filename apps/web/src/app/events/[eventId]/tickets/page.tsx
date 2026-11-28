"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { getEvents } from "@/lib/events";
import TicketSelection from "./TicketSelection";
import { useAsyncData } from "@/lib/use-async-data";
import AppHeader from "@/app/components/AppHeader";

function TicketsLoading() {
  return (
    <Stack spacing={2} role="status" aria-label="Loading event tickets">
      <Typography color="text.secondary">Loading event tickets…</Typography>
      <Skeleton variant="rounded" height={170} />
      <Skeleton variant="rounded" height={240} />
    </Stack>
  );
}

function EventLoader({ eventId }: { eventId: string }) {
  const { data, status: state, reload } = useAsyncData(getEvents);
  const event = data?.find((item) => item.id === eventId);

  if (state === "loading") return <TicketsLoading />;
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
        We couldn’t load this event. Please try again.
      </Alert>
    );
  if (!event)
    return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography component="h2" variant="h6">
          Event not found
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          This event may no longer be listed. Browse the events page to find
          another experience.
        </Typography>
        <Button component={Link} href="/" sx={{ mt: 2 }}>
          Browse events
        </Button>
      </Paper>
    );
  return <TicketSelection event={event} />;
}

function EventTickets() {
  const { eventId } = useParams<{ eventId: string }>();
  return <EventLoader key={eventId} eventId={eventId} />;
}

export default function EventTicketsPage() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <AppHeader />
      <Box component="main">
        <Button component={Link} href="/" color="inherit" sx={{ mb: 2 }}>
          ← Back to events
        </Button>
        <Typography component="h1" variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
          Get tickets
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Choose your tickets, reserve them, and review your order.
        </Typography>
        <Suspense fallback={<TicketsLoading />}>
          <EventTickets />
        </Suspense>
      </Box>
    </Container>
  );
}
