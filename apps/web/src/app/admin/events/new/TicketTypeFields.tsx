import type { ChangeEvent } from "react";
import { Box, IconButton, SvgIcon, TextField } from "@mui/material";
import type { TicketRow, TicketingErrors } from "./ticketing-form";

interface Props {
  ticket: TicketRow;
  poolKey: number;
  index: number;
  startsAtLocal: string;
  disabled: boolean;
  canRemove: boolean;
  errors: TicketingErrors;
  onChange: (field: keyof Omit<TicketRow, "key">, value: string) => void;
  onRemove: () => void;
}

export default function TicketTypeFields({
  ticket,
  poolKey,
  index,
  startsAtLocal,
  disabled,
  canRemove,
  errors,
  onChange,
  onRemove,
}: Props) {
  const suffix = `${poolKey}-${ticket.key}`;
  const field = (
    name: keyof Omit<TicketRow, "key">,
    errorName: string = name,
  ) => {
    const id = `ticket-${errorName}-${suffix}`;
    return {
      id,
      value: ticket[name],
      required: true,
      fullWidth: true,
      size: "small" as const,
      disabled,
      error: Boolean(errors[id]),
      helperText: errors[id],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange(name, event.target.value),
    };
  };
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) auto",
        gap: 1,
        alignItems: "start",
      }}
    >
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(0, 1fr) minmax(0, 0.7fr) minmax(0, 1.3fr)",
          },
        }}
      >
        <TextField
          {...field("name")}
          label="Ticket type"
          placeholder="e.g. Adult, Child"
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { maxLength: 100 },
          }}
        />
        <TextField
          {...field("price")}
          label="Price (NZD)"
          placeholder="0.00"
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: {
              inputMode: "decimal",
              maxLength: 10,
              pattern: "(0|[1-9][0-9]{0,6})(\\.[0-9]{1,2})?",
              title:
                "Enter a price from 0 to 9,999,999.99 with at most two decimal places.",
            },
          }}
        />
        <TextField
          {...field("salesOpenAtLocal", "sale")}
          label="On sale from"
          type="datetime-local"
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { max: startsAtLocal },
          }}
        />
      </Box>
      <IconButton
        type="button"
        size="small"
        disabled={disabled || !canRemove}
        onClick={onRemove}
        aria-label={`Remove ${ticket.name.trim() || `ticket type ${index + 1}`}`}
        title="Remove ticket type"
        sx={{ mt: 0.5 }}
      >
        <SvgIcon fontSize="small">
          <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zm2-10h8v10H8V9zm7.5-5-1-1h-5l-1 1H5v2h14V4z" />
        </SvgIcon>
      </IconButton>
    </Box>
  );
}
