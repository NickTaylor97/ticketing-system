import {
  Box,
  Button,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import {
  totalCapacity,
  type InventoryPoolForm,
  type EventDetailsForm,
} from "./ticketing-form";

interface Props {
  details: EventDetailsForm;
  pools: InventoryPoolForm[];
  disabled?: boolean;
  onEditDetails: () => void;
  onEditTicketing: () => void;
}

function formatLocalTime(value: string) {
  const [date, time] = value.split("T");
  // These are venue wall-clock values, not instants to convert to the viewer's timezone.
  const formattedDate = new Intl.DateTimeFormat("en-NZ", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
  return `${formattedDate} at ${time}`;
}

export default function EventReview({
  details,
  pools,
  disabled = false,
  onEditDetails,
  onEditTicketing,
}: Props) {
  const capacity = totalCapacity(pools);
  const summary = [
    ["Event name", details.title],
    ["Category", details.category],
    ["Venue & city", details.venue],
    ["Starts at", formatLocalTime(details.startsAtLocal)],
    ["Venue timezone", details.timeZone],
    ["Description", details.description],
  ];

  return (
    <Stack spacing={3}>
      <Box component="section" aria-labelledby="review-details-heading">
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between", mb: 2 }}
        >
          <Typography id="review-details-heading" variant="h6" component="h2">
            Event details
          </Typography>
          <Button type="button" disabled={disabled} onClick={onEditDetails}>
            Edit event details
          </Button>
        </Stack>
        <Box
          component="dl"
          sx={{
            m: 0,
            display: "grid",
            gap: 2,
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
          }}
        >
          {summary.map(([label, value]) => (
            <Box
              key={label}
              sx={{
                minWidth: 0,
                ...(label === "Description" && { gridColumn: "1 / -1" }),
              }}
            >
              <Typography component="dt" variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography
                component="dd"
                sx={{ m: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
              >
                {value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      <Divider />
      <Box component="section" aria-labelledby="review-ticketing-heading">
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between", mb: 1 }}
        >
          <Typography id="review-ticketing-heading" variant="h6" component="h2">
            Ticketing
          </Typography>
          <Button type="button" disabled={disabled} onClick={onEditTicketing}>
            Edit ticketing
          </Button>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Prices in NZD · All times are local to {details.timeZone}.
        </Typography>
        <Stack spacing={3}>
          {pools.map((pool) => (
            <Box
              key={pool.key}
              component="section"
              aria-labelledby={`review-pool-${pool.key}`}
              sx={{
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
                overflow: "hidden",
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={0.5}
                sx={{
                  px: 2,
                  py: 1.5,
                  bgcolor: "action.hover",
                  justifyContent: "space-between",
                }}
              >
                <Typography
                  id={`review-pool-${pool.key}`}
                  component="h3"
                  variant="subtitle1"
                  sx={{ fontWeight: 700, overflowWrap: "anywhere" }}
                >
                  {pool.name}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ alignSelf: { sm: "center" } }}
                >
                  {pool.allocationType === "allocated"
                    ? "Reserved seating · Seating plan required · Capacity pending"
                    : `General admission · ${Number(pool.capacity).toLocaleString("en-NZ")} tickets`}
                </Typography>
              </Stack>
              <TableContainer>
                <Table
                  size="small"
                  aria-label={`${pool.name} ticket types to review`}
                  sx={{ minWidth: 480 }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell>Ticket type</TableCell>
                      <TableCell align="right">Price (NZD)</TableCell>
                      <TableCell>On sale from</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pool.ticketTypes.map((ticket) => (
                      <TableRow key={ticket.key}>
                        <TableCell
                          component="th"
                          scope="row"
                          sx={{ overflowWrap: "anywhere", maxWidth: 240 }}
                        >
                          {ticket.name}
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                          {new Intl.NumberFormat("en-NZ", {
                            style: "currency",
                            currency: "NZD",
                          }).format(Number(ticket.price))}
                        </TableCell>
                        <TableCell>
                          {formatLocalTime(ticket.salesOpenAtLocal)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          ))}
        </Stack>
        <Typography sx={{ mt: 2, fontWeight: 600 }}>
          Total capacity:{" "}
          {capacity === null
            ? "Pending seating plan"
            : `${capacity.toLocaleString("en-NZ")} tickets`}{" "}
          across {pools.length} {pools.length === 1 ? "group" : "groups"}
        </Typography>
      </Box>
    </Stack>
  );
}
