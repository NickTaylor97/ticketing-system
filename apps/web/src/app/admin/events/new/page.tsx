"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Snackbar,
  Step,
  StepLabel,
  Stepper,
  Typography,
} from "@mui/material";
import EventReview from "./EventReview";
import EventDetailsFields from "./EventDetailsFields";
import AppHeader from "@/app/components/AppHeader";
import TicketingFields from "./TicketingFields";
import {
  newInventoryPool,
  toCreateEventRequest,
  validateTicketingNames,
  type InventoryPoolForm,
  type TicketingErrors,
} from "./ticketing-form";

import { createEvent, type CreatedEventResponse } from "@/lib/events";

const emptyDetails = {
  title: "",
  category: "",
  description: "",
  startsAtLocal: "",
  timeZone: "Pacific/Auckland",
  venue: "",
};

export default function NewEventPage() {
  const [step, setStep] = useState(0);
  const [details, setDetails] = useState(emptyDetails);
  const [pools, setPools] = useState<InventoryPoolForm[]>([
    { ...newInventoryPool(1), name: "General admission" },
  ]);
  const nextPoolKey = useRef(2);
  const [ticketingErrors, setTicketingErrors] = useState<TicketingErrors>({});
  const [removedPool, setRemovedPool] = useState<{
    pool: InventoryPoolForm;
    index: number;
  } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishedEvent, setPublishedEvent] =
    useState<CreatedEventResponse | null>(null);
  const submissionInFlight = useRef(false);
  const locked = publishing || publishedEvent !== null;
  const hasReservedSeating = pools.some(
    (pool) => pool.allocationType === "allocated",
  );

  function updateDetail(field: keyof typeof emptyDetails, value: string) {
    setDetails((previous) => ({ ...previous, [field]: value }));
  }

  function changeStep(next: number) {
    if (locked) return;
    setStep(next);
    setError("");
    heading.current?.focus();
  }

  function validateStep() {
    const invalid = form.current?.querySelector<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("input:invalid, select:invalid, textarea:invalid");
    if (invalid) {
      const label =
        invalid.labels?.[0]?.textContent?.replace(/\s*\*$/, "") ||
        "the highlighted field";
      setError(`Please check ${label}: ${invalid.validationMessage}`);
      invalid.reportValidity();
      return false;
    }
    return true;
  }

  function nextStep() {
    if (step === 2) return;
    if (step === 1) {
      const errors = validateTicketingNames(pools);
      form.current
        ?.querySelectorAll<HTMLInputElement>("input:invalid")
        .forEach((input) => {
          errors[input.id] ??= input.validationMessage;
        });
      setTicketingErrors(errors);
      if (Object.keys(errors).length) {
        setError("Check the highlighted ticketing fields before continuing.");
        const firstInvalid = Array.from(
          form.current?.querySelectorAll<HTMLInputElement>("input") ?? [],
        ).find((input) => errors[input.id]);
        firstInvalid?.focus();
        return;
      }
    } else if (!validateStep()) return;
    if (step === 0) {
      if (Object.values(details).some((value) => !value.trim())) {
        setError(
          "Complete all event details before continuing. Fields cannot contain only spaces.",
        );
        return;
      }
    }
    changeStep(step + 1);
  }

  async function publishEvent() {
    if (submissionInFlight.current || publishedEvent || step !== 2) return;
    setError("");
    submissionInFlight.current = true;
    setPublishing(true);
    try {
      const payload = toCreateEventRequest(details, pools);
      const created = await createEvent(payload);
      setPublishedEvent(created);
      setRemovedPool(null);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not publish the event. Please try again.",
      );
      submissionInFlight.current = false;
    } finally {
      setPublishing(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 2) void publishEvent();
    else nextStep();
  }

  return (
    <>
      <Container maxWidth="lg">
        <AppHeader
          actions={
            <Button component={Link} href="/" color="inherit">
              ← Return home
            </Button>
          }
        />
      </Container>
      <Container
        component="main"
        maxWidth={step > 0 ? "lg" : "md"}
        sx={{ pt: { xs: 3, md: 5 }, pb: 8 }}
      >
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ letterSpacing: 1.8 }}
        >
          Gather / Event organiser
        </Typography>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{
            mt: 1,
            mb: 4,
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
          }}
        >
          <Box>
            <Typography
              ref={heading}
              tabIndex={-1}
              variant="h4"
              component="h1"
              sx={{ mb: 1, letterSpacing: -1, fontWeight: 700 }}
            >
              {["Create an event", "Ticketing", "Review event"][step]}
            </Typography>
            <Typography color="text.secondary">
              {step === 0
                ? "Start with the details, then configure your tickets."
                : step === 1
                  ? `Set up ticket groups and admission types for ${details.title}.`
                  : "Check your event details, ticket groups, and pricing."}
            </Typography>
          </Box>
          <Chip
            label={
              publishedEvent
                ? "Published"
                : publishing
                  ? "Publishing…"
                  : "Not published"
            }
            color={publishedEvent ? "success" : "default"}
            variant="outlined"
          />
        </Stack>
        <Stepper activeStep={step} sx={{ mb: 4 }}>
          {["Event details", "Ticketing", "Review"].map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
        <Paper
          key={step}
          ref={form}
          component="form"
          noValidate
          onSubmit={submit}
          variant="outlined"
          sx={{ p: { xs: 2.5, sm: 4 } }}
        >
          <Stack spacing={4}>
            {step === 0 ? (
              <EventDetailsFields details={details} onChange={updateDetail} />
            ) : step === 1 ? (
              <TicketingFields
                pools={pools}
                timeZone={details.timeZone}
                startsAtLocal={details.startsAtLocal}
                disabled={locked}
                errors={ticketingErrors}
                onChange={(updated) => {
                  setPools((previous) =>
                    previous.map((pool) =>
                      pool.key === updated.key ? updated : pool,
                    ),
                  );
                  setTicketingErrors({});
                  setError("");
                }}
                onAdd={() => {
                  const pool = newInventoryPool(nextPoolKey.current++);
                  setPools((previous) => [...previous, pool]);
                  setTicketingErrors({});
                }}
                onRemove={(key) => {
                  const index = pools.findIndex((pool) => pool.key === key);
                  if (index < 0 || pools.length === 1) return;
                  setRemovedPool({ pool: pools[index], index });
                  setPools((previous) =>
                    previous.filter((pool) => pool.key !== key),
                  );
                  setTicketingErrors({});
                  setError("");
                }}
              />
            ) : (
              <EventReview
                details={details}
                pools={pools}
                disabled={locked}
                onEditDetails={() => changeStep(0)}
                onEditTicketing={() => changeStep(1)}
              />
            )}
            {publishedEvent && (
              <Alert severity="success">
                Your event is published and now appears in the public event
                catalogue.
              </Alert>
            )}
            {step === 2 && hasReservedSeating && (
              <Alert severity="info">
                Reserved seating requires a seating plan before publishing.
                Seating plan setup is coming soon; switch those pools to general
                admission to publish this event.
              </Alert>
            )}
            {error && <Alert severity="error">{error}</Alert>}
            <Divider />
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { xs: "stretch", sm: "center" } }}
            >
              {step > 0 && (
                <Button
                  type="button"
                  variant="outlined"
                  disabled={locked}
                  onClick={() => changeStep(step - 1)}
                >
                  Back
                </Button>
              )}
              {step < 2 ? (
                <Button
                  type="button"
                  variant="contained"
                  size="large"
                  onClick={nextStep}
                >
                  {step === 0 ? "Next: Ticketing" : "Next: Review"}
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={locked || hasReservedSeating}
                  aria-describedby="publishing-note"
                >
                  {publishing
                    ? "Publishing…"
                    : publishedEvent
                      ? "Published"
                      : "Publish event"}
                </Button>
              )}
              <Button
                component={Link}
                href="/"
                color="inherit"
                disabled={publishing}
              >
                {publishedEvent ? "Return home" : "Cancel"}
              </Button>
              <Typography
                id="publishing-note"
                variant="caption"
                color="text.secondary"
                sx={{ flex: 1, textAlign: { xs: "center", sm: "right" } }}
              >
                {publishedEvent
                  ? "Your event is live in the catalogue."
                  : step === 2
                    ? "Publishing makes your event visible in the public catalogue."
                    : "Your changes stay in this form. Leaving or refreshing discards them."}
              </Typography>
            </Stack>
          </Stack>
        </Paper>
      </Container>
      <Snackbar
        open={Boolean(removedPool)}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setRemovedPool(null);
        }}
        message={`${removedPool?.pool.name.trim() || "Ticket group"} removed with its ticket types.`}
        action={
          <>
            <Button
              color="inherit"
              size="small"
              disabled={locked || pools.length >= 50}
              onClick={() => {
                if (!removedPool) return;
                setPools((previous) => {
                  const restored = [...previous];
                  restored.splice(
                    Math.min(removedPool.index, restored.length),
                    0,
                    removedPool.pool,
                  );
                  return restored;
                });
                setRemovedPool(null);
                setTicketingErrors({});
                if (step === 2) changeStep(1);
              }}
            >
              Undo
            </Button>
            <Button
              color="inherit"
              size="small"
              onClick={() => setRemovedPool(null)}
            >
              Dismiss
            </Button>
          </>
        }
      />
    </>
  );
}
