import { Box, Button, Stack, Typography } from "@mui/material";
import TicketGroupCard from "./TicketGroupCard";
import {
  totalCapacity,
  type InventoryPoolForm,
  type TicketingErrors,
} from "./ticketing-form";

interface Props {
  pools: InventoryPoolForm[];
  timeZone: string;
  startsAtLocal: string;
  disabled: boolean;
  errors: TicketingErrors;
  onChange: (pool: InventoryPoolForm) => void;
  onAdd: () => void;
  onRemove: (key: number) => void;
}

export default function TicketingFields({
  pools,
  timeZone,
  startsAtLocal,
  disabled,
  errors,
  onChange,
  onAdd,
  onRemove,
}: Props) {
  const capacity = totalCapacity(pools);
  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h6" component="h2">
          Ticket groups & pricing
        </Typography>
        <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>
          Ticket types in a group share its available capacity. Use separate
          groups for areas with their own capacity.
        </Typography>
        <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>
          Prices are in NZD. On-sale times use the event’s timezone: {timeZone}.
        </Typography>
      </Box>
      {pools.map((pool, index) => (
        <TicketGroupCard
          key={pool.key}
          pool={pool}
          index={index}
          startsAtLocal={startsAtLocal}
          disabled={disabled}
          canRemove={pools.length > 1}
          errors={errors}
          onChange={onChange}
          onRemove={() => onRemove(pool.key)}
        />
      ))}
      <Box>
        <Button
          type="button"
          variant="outlined"
          disabled={disabled || pools.length >= 50}
          onClick={onAdd}
        >
          + Add ticket group
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Create a separate capacity for areas such as VIP or Balcony.
        </Typography>
      </Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{
          p: 2,
          bgcolor: "action.hover",
          borderRadius: 2,
          justifyContent: "space-between",
        }}
      >
        <Typography sx={{ fontWeight: 700 }}>
          Total capacity:{" "}
          {capacity === null
            ? "Pending seating plan"
            : `${capacity.toLocaleString("en-NZ")} tickets`}
        </Typography>
        <Typography color="text.secondary">
          Across {pools.length} {pools.length === 1 ? "group" : "groups"} ·{" "}
          {pools.reduce((sum, pool) => sum + pool.ticketTypes.length, 0)} ticket
          types
        </Typography>
      </Stack>
    </Stack>
  );
}
