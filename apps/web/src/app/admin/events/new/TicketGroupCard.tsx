import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import TicketTypeFields from "./TicketTypeFields";
import {
  newTicketRow,
  type InventoryPoolForm,
  type TicketingErrors,
} from "./ticketing-form";

interface Props {
  pool: InventoryPoolForm;
  index: number;
  startsAtLocal: string;
  disabled: boolean;
  canRemove: boolean;
  errors: TicketingErrors;
  onChange: (pool: InventoryPoolForm) => void;
  onRemove: () => void;
}

export default function TicketGroupCard({
  pool,
  index,
  startsAtLocal,
  disabled,
  canRemove,
  errors,
  onChange,
  onRemove,
}: Props) {
  const headingId = `pool-heading-${pool.key}`;
  const reservedSeating = pool.allocationType === "allocated";
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-labelledby={headingId}
      sx={{ overflow: "hidden", borderRadius: 2 }}
    >
      <Stack
        direction="row"
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          bgcolor: "action.hover",
        }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: "center", minWidth: 0 }}
        >
          <Typography
            id={headingId}
            component="h3"
            variant="subtitle1"
            sx={{ fontWeight: 700, overflowWrap: "anywhere" }}
          >
            {pool.name.trim() || `Ticket group ${index + 1}`}
          </Typography>
          <Chip
            size="small"
            variant="outlined"
            label={`${pool.ticketTypes.length} ${pool.ticketTypes.length === 1 ? "type" : "types"}`}
          />
        </Stack>
        <Button
          type="button"
          size="small"
          color="error"
          disabled={disabled || !canRemove}
          onClick={onRemove}
          aria-label={`Remove ${pool.name.trim() || `ticket group ${index + 1}`} group`}
          sx={{ flexShrink: 0 }}
        >
          Remove group
        </Button>
      </Stack>
      <Stack spacing={3} sx={{ p: { xs: 2, sm: 3 } }}>
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: {
              xs: "1fr",
              sm: "minmax(0, 1.5fr) minmax(0, 1fr)",
            },
          }}
        >
          <TextField
            id={`pool-name-${pool.key}`}
            label="Group name"
            required
            fullWidth
            size="small"
            disabled={disabled}
            placeholder="e.g. General admission, VIP, Balcony"
            value={pool.name}
            onChange={(event) =>
              onChange({ ...pool, name: event.target.value })
            }
            error={Boolean(errors[`pool-name-${pool.key}`])}
            helperText={errors[`pool-name-${pool.key}`]}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { maxLength: 100 },
            }}
          />
          <TextField
            id={`pool-type-${pool.key}`}
            label="Admission type"
            select
            required
            fullWidth
            size="small"
            disabled={disabled}
            value={pool.allocationType}
            onChange={(event) =>
              onChange({
                ...pool,
                allocationType:
                  event.target.value === "allocated"
                    ? "allocated"
                    : "unallocated",
              })
            }
            helperText={
              reservedSeating
                ? "Each booking reserves specific seats."
                : "Each booking reserves a quantity of places."
            }
            slotProps={{
              inputLabel: { shrink: true },
              select: { native: true },
            }}
          >
            <option value="unallocated">General admission</option>
            <option value="allocated">Reserved seating</option>
          </TextField>
          {!reservedSeating && (
            <TextField
              id={`pool-capacity-${pool.key}`}
              label="Group capacity"
              required
              fullWidth
              size="small"
              type="number"
              disabled={disabled}
              placeholder="500"
              value={pool.capacity}
              onChange={(event) =>
                onChange({ ...pool, capacity: event.target.value })
              }
              error={Boolean(errors[`pool-capacity-${pool.key}`])}
              helperText={
                errors[`pool-capacity-${pool.key}`] ||
                "Shared by all ticket types in this group."
              }
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: {
                  min: 1,
                  max: 2147483647,
                  step: 1,
                  inputMode: "numeric",
                },
              }}
            />
          )}
        </Box>
        {reservedSeating && (
          <Alert severity="info">
            Reserved seating requires a seating plan. Seating plan selection is
            coming soon; you can preview ticket pricing, but this group’s
            capacity is not yet configured.
          </Alert>
        )}
        <Divider />
        <Stack spacing={2.5}>
          {pool.ticketTypes.map((ticket, ticketIndex) => (
            <TicketTypeFields
              key={ticket.key}
              ticket={ticket}
              poolKey={pool.key}
              index={ticketIndex}
              startsAtLocal={startsAtLocal}
              disabled={disabled}
              canRemove={pool.ticketTypes.length > 1}
              errors={errors}
              onChange={(field, value) =>
                onChange({
                  ...pool,
                  ticketTypes: pool.ticketTypes.map((row) =>
                    row.key === ticket.key ? { ...row, [field]: value } : row,
                  ),
                })
              }
              onRemove={() =>
                onChange({
                  ...pool,
                  ticketTypes: pool.ticketTypes.filter(
                    (row) => row.key !== ticket.key,
                  ),
                })
              }
            />
          ))}
        </Stack>
        <Box>
          <Button
            type="button"
            variant="outlined"
            size="small"
            disabled={disabled || pool.ticketTypes.length >= 50}
            onClick={() =>
              onChange({
                ...pool,
                ticketTypes: [
                  ...pool.ticketTypes,
                  newTicketRow(
                    Math.max(...pool.ticketTypes.map((ticket) => ticket.key)) +
                      1,
                  ),
                ],
              })
            }
          >
            + Add ticket type
          </Button>
        </Box>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ bgcolor: "action.hover", p: 1.5, borderRadius: 1 }}
        >
          {reservedSeating
            ? "Ticket types in this group will share the seats in its selected section. Each ticket reserves one seat."
            : pool.capacity && Number(pool.capacity) > 0
              ? `All ticket types in this group share ${Number(pool.capacity).toLocaleString("en-NZ")} available tickets.`
              : "Set a capacity for this group. Each ticket sold uses one place, regardless of ticket type."}
        </Typography>
      </Stack>
    </Paper>
  );
}
