import type { ChangeEvent } from "react";
import { Box, Divider, Stack, TextField, Typography } from "@mui/material";
import { eventCategories } from "@/lib/events";
import type { EventDetailsForm } from "./ticketing-form";

interface Props {
  details: EventDetailsForm;
  onChange: (field: keyof EventDetailsForm, value: string) => void;
}

export default function EventDetailsFields({ details, onChange }: Props) {
  const field = (name: keyof EventDetailsForm, maxLength?: number) => ({
    id: name,
    name,
    value: details[name],
    required: true,
    fullWidth: true,
    slotProps: { inputLabel: { shrink: true }, htmlInput: { maxLength } },
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(name, event.target.value),
  });
  return (
    <>
      <Stack
        component="section"
        spacing={2.5}
        aria-labelledby="essentials-heading"
      >
        <Box>
          <Typography id="essentials-heading" variant="h6" component="h2">
            The essentials
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Fields marked * are required.
          </Typography>
        </Box>
        <TextField
          {...field("title", 200)}
          label="Event name"
          placeholder="e.g. London Winter Jazz"
        />
        <TextField
          {...field("category")}
          label="Category"
          select
          slotProps={{
            inputLabel: { shrink: true },
            select: { native: true },
          }}
        >
          <option value="" disabled>
            Choose a category
          </option>
          {eventCategories.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </TextField>
        <TextField
          {...field("description", 5000)}
          label="Description"
          multiline
          rows={5}
          placeholder="Tell guests what makes this event special."
        />
      </Stack>
      <Divider />
      <Stack
        component="section"
        spacing={2.5}
        aria-labelledby="schedule-heading"
      >
        <Typography id="schedule-heading" variant="h6" component="h2">
          When & where
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 2.5,
          }}
        >
          <TextField
            {...field("startsAtLocal")}
            label="Local start date & time"
            type="datetime-local"
            helperText="Enter the time at the venue."
          />
          <TextField
            {...field("timeZone")}
            label="Venue timezone"
            select
            slotProps={{
              inputLabel: { shrink: true },
              select: { native: true },
            }}
            helperText="Choose the timezone where the event takes place."
          >
            <option value="Pacific/Auckland">
              Auckland — Pacific/Auckland
            </option>
            <option value="Europe/London">London — Europe/London</option>
            <option value="Australia/Sydney">Sydney — Australia/Sydney</option>
            <option value="America/New_York">
              New York — America/New_York
            </option>
            <option value="America/Los_Angeles">
              Los Angeles — America/Los_Angeles
            </option>
            <option value="Europe/Paris">Paris — Europe/Paris</option>
            <option value="Asia/Tokyo">Tokyo — Asia/Tokyo</option>
            <option value="UTC">UTC</option>
          </TextField>
        </Box>
        <TextField
          {...field("venue", 300)}
          label="Venue & city"
          placeholder="e.g. Riverside Sessions, London"
        />
      </Stack>
    </>
  );
}
