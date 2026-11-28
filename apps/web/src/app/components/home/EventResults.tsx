import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  SvgIcon,
  Typography,
} from "@mui/material";
import type { EventSummary } from "@/lib/events";
import type { LoadState } from "@/lib/use-async-data";

interface Props {
  events: EventSummary[];
  loadState: LoadState;
  saved: string[];
  savedOnly: boolean;
  onSelect: (event: EventSummary) => void;
  onToggleSaved: (id: string) => void;
  onRetry: () => void;
  onReset: () => void;
}

export default function EventResults({
  events,
  loadState,
  saved,
  savedOnly,
  onSelect,
  onToggleSaved,
  onRetry,
  onReset,
}: Props) {
  return (
    <>
      {loadState === "loading" && (
        <Stack spacing={2} role="status" aria-label="Loading events">
          <Typography color="text.secondary">Loading events…</Typography>
          <Skeleton variant="rounded" height={240} />
        </Stack>
      )}
      {loadState === "error" && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" onClick={onRetry}>
              Try again
            </Button>
          }
        >
          We couldn’t load events. Please try again in a moment.
        </Alert>
      )}
      <Box
        aria-busy={loadState === "loading"}
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 3,
        }}
      >
        {events.map((event) => (
          <Card
            component="article"
            variant="outlined"
            key={event.id}
            sx={{ position: "relative" }}
          >
            <CardActionArea
              onClick={() => onSelect(event)}
              aria-label={`View ${event.title}`}
              sx={{ height: "100%" }}
            >
              <CardMedia
                image={event.image}
                sx={{ height: 180, bgcolor: "action.hover" }}
              />
              <CardContent>
                <Typography variant="caption" color="primary">
                  {event.date}
                </Typography>
                <Typography component="h3" variant="h6" sx={{ my: 1 }}>
                  {event.title}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  {event.venue}
                </Typography>
                <Stack
                  direction="row"
                  useFlexGap
                  spacing={1}
                  sx={{ flexWrap: "wrap" }}
                >
                  <Chip component="span" size="small" label={event.category} />
                  {event.tag.map((tag) => (
                    <Chip
                      component="span"
                      key={tag}
                      size="small"
                      color={event.featured ? "warning" : "default"}
                      label={tag}
                    />
                  ))}
                </Stack>
              </CardContent>
            </CardActionArea>
            <IconButton
              aria-label={`${saved.includes(event.id) ? "Unsave" : "Save"} ${event.title}`}
              aria-pressed={saved.includes(event.id)}
              onClick={() => onToggleSaved(event.id)}
              disableRipple
              sx={{
                position: "absolute",
                right: 12,
                top: 12,
                width: 44,
                height: 44,
                color: "common.white",
                "&.Mui-focusVisible": {
                  outline: "2px solid currentColor",
                  outlineOffset: 2,
                },
                "&:hover, &.Mui-focusVisible": {
                  bgcolor: "transparent",
                  "& svg": { fill: "currentColor" },
                },
              }}
            >
              <SvgIcon
                sx={{
                  fill: saved.includes(event.id) ? "currentColor" : "none",
                  stroke: "currentColor",
                  strokeWidth: 1.8,
                  filter: "drop-shadow(0 1px 2px rgb(0 0 0 / 45%))",
                }}
              >
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
              </SvgIcon>
            </IconButton>
          </Card>
        ))}
      </Box>
      {loadState === "loaded" && !events.length && (
        <Paper variant="outlined" sx={{ p: 5, textAlign: "center" }}>
          <Typography component="h3" variant="h6">
            {savedOnly
              ? "Your next great memory is waiting."
              : "No events found just yet."}
          </Typography>
          <Typography color="text.secondary" sx={{ my: 2 }}>
            {savedOnly
              ? "Tap the heart on an event to keep it here."
              : "Try a different search or explore another category."}
          </Typography>
          <Button onClick={onReset}>Explore all events ↗</Button>
        </Paper>
      )}
    </>
  );
}
