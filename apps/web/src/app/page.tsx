"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import AppHeader from "./components/AppHeader";
import MyTicketsLink from "./components/MyTicketsLink";
import HomeHero from "./components/home/HomeHero";
import EventResults from "./components/home/EventResults";
import EventDetails from "./components/home/EventDetails";
import { useEvents } from "./components/home/useEvents";
import { eventCategories, type EventSummary } from "@/lib/events";

const categories = ["All events", ...eventCategories];

function CopyrightYear() {
  return new Date().getFullYear();
}
export default function Home() {
  const { events, loadState, retry } = useEvents();
  const featuredEvent = events.find((event) => event.featured) ?? events[0];
  const [category, setCategory] = useState("All events");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [selected, setSelected] = useState<EventSummary | null>(null);
  const [expanded, setExpanded] = useState(false);
  const filtered = events.filter(
    (e) =>
      (category === "All events" || e.category === category) &&
      (!savedOnly || saved.includes(e.id)) &&
      `${e.title} ${e.venue} ${e.category}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const browse = () =>
    document.getElementById("events")?.scrollIntoView({ behavior: "smooth" });

  function clearSearch() {
    setSearch("");
    setQuery("");
  }

  function showAllEvents() {
    setCategory("All events");
    clearSearch();
    setSavedOnly(false);
    setExpanded(true);
  }

  function toggleSaved(id: string) {
    setSaved((current) =>
      current.includes(id)
        ? current.filter((savedId) => savedId !== id)
        : [...current, id],
    );
  }

  return (
    <Container maxWidth="lg">
      <AppHeader>
        <Button
          href="#events"
          color="inherit"
          onClick={() => setSavedOnly(false)}
        >
          Discover
        </Button>
        <Button
          color="inherit"
          aria-pressed={savedOnly}
          onClick={() => {
            setSavedOnly(true);
            browse();
          }}
        >
          Saved events{saved.length > 0 ? ` (${saved.length})` : ""}
        </Button>
        <MyTicketsLink />
        <Button component={Link} href="/admin/events/new" color="inherit">
          Create event
        </Button>
      </AppHeader>
      <Box component="main">
        <HomeHero
          featuredEvent={featuredEvent}
          query={query}
          onQueryChange={setQuery}
          onSearch={() => {
            setSearch(query.trim());
            setSavedOnly(false);
            setExpanded(true);
            browse();
          }}
          onSelect={setSelected}
        />
        <Box
          component="section"
          id="events"
          sx={{
            borderTop: 1,
            borderColor: "divider",
            pt: 4,
            scrollMarginTop: 24,
          }}
        >
          <Typography variant="overline" color="text.secondary">
            Make room for a good time
          </Typography>
          <Typography component="h2" variant="h4" sx={{ mb: 3 }}>
            {savedOnly
              ? "Your saved experiences"
              : "Your next “remember when?”"}
          </Typography>
          <Stack
            direction="row"
            useFlexGap
            spacing={1}
            sx={{ flexWrap: "wrap", mb: 3, alignItems: "center" }}
          >
            {categories.map((name) => (
              <Chip
                key={name}
                label={name}
                clickable
                color={category === name ? "primary" : "default"}
                variant={category === name ? "filled" : "outlined"}
                aria-pressed={category === name}
                onClick={() => {
                  setCategory(name);
                  setExpanded(true);
                }}
              />
            ))}
            <Button onClick={showAllEvents} sx={{ ml: { sm: "auto" } }}>
              View all events ↗
            </Button>
          </Stack>
          {search && (
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", mb: 2 }}
            >
              <Typography variant="body2">Results for “{search}”</Typography>
              <Button size="small" onClick={clearSearch}>
                Clear search ×
              </Button>
            </Stack>
          )}
          <EventResults
            events={filtered.slice(0, expanded ? filtered.length : 4)}
            loadState={loadState}
            saved={saved}
            savedOnly={savedOnly}
            onSelect={setSelected}
            onToggleSaved={toggleSaved}
            onRetry={retry}
            onReset={showAllEvents}
          />
        </Box>
        <Paper
          component="section"
          variant="outlined"
          sx={{ p: 3, my: 5, bgcolor: "action.hover" }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{
              justifyContent: "space-between",
              alignItems: { sm: "center" },
            }}
          >
            <Box>
              <Typography component="h2" variant="h5">
                Less scrolling. More living.
              </Typography>
              <Typography color="text.secondary">
                Your next favourite memory is closer than you think.
              </Typography>
            </Box>
            <Button
              variant="outlined"
              onClick={() => {
                showAllEvents();
                browse();
              }}
            >
              Explore something new ↗
            </Button>
          </Stack>
        </Paper>
      </Box>
      <Box
        component="footer"
        sx={{ py: 3, borderTop: 1, borderColor: "divider" }}
      >
        <Typography variant="body2" color="text.secondary">
          ©{" "}
          <Suspense fallback={null}>
            <CopyrightYear />
          </Suspense>{" "}
          Gather · Made for getting together.
        </Typography>
      </Box>
      <EventDetails
        event={selected}
        saved={!!selected && saved.includes(selected.id)}
        onClose={() => setSelected(null)}
        onToggleSaved={toggleSaved}
      />
    </Container>
  );
}
