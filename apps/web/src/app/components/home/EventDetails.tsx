import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Button,
  CardMedia,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import type { EventSummary } from "@/lib/events";

function EventTicketButton({
  event,
  onNotify,
  onNavigate,
}: {
  event: EventSummary;
  onNotify: () => void;
  onNavigate: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const hasTicketsOnSale =
    new Date(event.startsAt).getTime() > now &&
    (event.inventoryPools ?? []).some((pool) =>
      pool.ticketTypes.some(
        (ticket) => new Date(ticket.salesOpenAt).getTime() <= now,
      ),
    );

  if (!hasTicketsOnSale)
    return (
      <Button variant="contained" onClick={onNotify}>
        Notify me
      </Button>
    );

  return (
    <Button
      component={Link}
      href={`/events/${event.id}/tickets`}
      onNavigate={onNavigate}
      variant="contained"
    >
      Get tickets
    </Button>
  );
}

interface Props {
  event: EventSummary | null;
  saved: boolean;
  onClose: () => void;
  onToggleSaved: (id: string) => void;
}

export default function EventDetails({
  event,
  saved,
  onClose,
  onToggleSaved,
}: Props) {
  const [notificationToastOpen, setNotificationToastOpen] = useState(false);
  return (
    <>
      <Dialog
        open={!!event}
        onClose={onClose}
        maxWidth="sm"
        fullWidth
        aria-labelledby="event-details-title"
      >
        <DialogTitle id="event-details-title">{event?.title}</DialogTitle>
        <DialogContent>
          {event && (
            <Stack spacing={2}>
              <CardMedia
                image={event.image}
                sx={{ height: 230, borderRadius: 1 }}
              />
              <Typography variant="body2" color="primary">
                {event.date} · {event.year}
              </Typography>
              <Typography>{event.venue}</Typography>
              <Typography sx={{ whiteSpace: "pre-wrap" }}>
                {event.description}
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
          <Button onClick={onClose}>Close</Button>
          <Button
            variant="outlined"
            onClick={() => event && onToggleSaved(event.id)}
          >
            {event && saved ? "Remove from saved" : "Save for later"}
          </Button>
          {event && (
            <EventTicketButton
              key={event.id}
              event={event}
              onNavigate={onClose}
              onNotify={() => {
                onClose();
                setNotificationToastOpen(true);
              }}
            />
          )}
        </DialogActions>
      </Dialog>
      <Snackbar
        open={notificationToastOpen}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setNotificationToastOpen(false);
        }}
        message="Ticket notifications are coming soon."
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() => setNotificationToastOpen(false)}
          >
            Dismiss
          </Button>
        }
      />
    </>
  );
}
