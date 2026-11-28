import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardMedia,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { EventSummary } from "@/lib/events";

const fallbackHeroImage =
  "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=85";

interface Props {
  featuredEvent?: EventSummary;
  query: string;
  onQueryChange: (query: string) => void;
  onSearch: () => void;
  onSelect: (event: EventSummary) => void;
}

export default function HomeHero({
  featuredEvent,
  query,
  onQueryChange,
  onSearch,
  onSelect,
}: Props) {
  return (
    <Box
      component="section"
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
        gap: { xs: 3, md: 6 },
        alignItems: "center",
        mb: 6,
      }}
    >
      <Stack spacing={3}>
        <Typography variant="overline">Good times start here</Typography>
        <Typography
          component="h1"
          variant="h2"
          sx={{
            fontWeight: 800,
            letterSpacing: -2,
            fontSize: { xs: 44, md: 64 },
          }}
        >
          Go out.
          <br />
          Find your{" "}
          <Box component="span" sx={{ color: "primary.main" }}>
            people.
          </Box>
        </Typography>
        <Typography color="text.secondary">
          Big nights. New discoveries. Moments that stay with you.
          <br />
          Find your next great experience, right here.
        </Typography>
        <Stack
          component="form"
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          onSubmit={(e) => {
            e.preventDefault();
            onSearch();
          }}
        >
          <TextField
            label="Search events"
            placeholder="Artists, events, or a little inspiration…"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            fullWidth
            size="small"
          />
          <Button type="submit" variant="contained" sx={{ flexShrink: 0 }}>
            Find events ↗
          </Button>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          For the “you had to be there” moments.
        </Typography>
      </Stack>
      <Card variant="outlined">
        <CardActionArea
          disabled={!featuredEvent}
          onClick={() => featuredEvent && onSelect(featuredEvent)}
          aria-label={
            featuredEvent ? `Explore ${featuredEvent.title}` : "Events loading"
          }
        >
          <CardMedia
            image={featuredEvent?.image || fallbackHeroImage}
            sx={{
              minHeight: 340,
              display: "flex",
              alignItems: "end",
              backgroundColor: "grey.800",
            }}
          >
            <Box
              sx={{
                p: 3,
                width: "100%",
                color: "common.white",
                background: "linear-gradient(transparent, rgba(0,0,0,.85))",
                pt: 8,
              }}
            >
              <Typography variant="overline">The weekend is calling</Typography>
              <Typography
                component="h2"
                variant="h4"
                sx={{ my: 1, fontWeight: 700 }}
              >
                {featuredEvent?.title ?? "Find your next experience"}
              </Typography>
              {featuredEvent && (
                <Typography>
                  {featuredEvent.featureDate} · {featuredEvent.venue}
                </Typography>
              )}
            </Box>
          </CardMedia>
        </CardActionArea>
      </Card>
    </Box>
  );
}
