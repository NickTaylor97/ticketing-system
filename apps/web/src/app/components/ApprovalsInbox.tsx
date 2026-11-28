"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ApprovalRequestError,
  getPendingApprovals,
  resolveApproval,
  type EventApprovalResponse,
} from "@/lib/event-approvals";

const contextLabels: Record<string, string> = {
  remaining: "Tickets remaining",
  capacity: "Total capacity",
  thresholdPercent: "Threshold (%)",
};

export default function ApprovalsInbox() {
  const [open, setOpen] = useState(false);
  const [approvals, setApprovals] = useState<EventApprovalResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [decisionError, setDecisionError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState<string | null>(null);
  const mounted = useRef(false);
  const poll = useRef<AbortController | null>(null);
  const action = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    if (document.hidden || poll.current || action.current) return;
    const controller = new AbortController();
    poll.current = controller;
    try {
      const pending = await getPendingApprovals(controller.signal);
      if (!controller.signal.aborted && mounted.current) {
        setApprovals(pending);
        setLoadError("");
        setLoaded(true);
      }
    } catch {
      if (!controller.signal.aborted && mounted.current) {
        setLoadError(
          "Could not refresh your inbox. Retrying every five seconds.",
        );
      }
    } finally {
      if (poll.current === controller) poll.current = null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const initialFetch = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => void refresh(), 5_000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      mounted.current = false;
      window.clearTimeout(initialFetch);
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      poll.current?.abort();
      poll.current = null;
      action.current?.abort();
    };
  }, [refresh]);

  async function decide(
    approval: EventApprovalResponse,
    decision: "approve" | "reject",
  ) {
    if (action.current) return;
    // Prevent an older poll response from putting a resolved item back in the inbox.
    poll.current?.abort();
    poll.current = null;
    const controller = new AbortController();
    action.current = controller;
    setSubmitting(approval.id);
    setDecisionError("");
    setNotice("");
    try {
      await resolveApproval(approval.id, decision, controller.signal);
      if (controller.signal.aborted || !mounted.current) return;
      setApprovals((items) => items.filter((item) => item.id !== approval.id));
      setNotice(
        `${approval.event.name}: ${decision === "approve" ? "approved" : "rejected"}.`,
      );
      if (decision === "approve")
        window.dispatchEvent(new Event("event-approval-resolved"));
    } catch (error) {
      if (controller.signal.aborted || !mounted.current) return;
      if (
        error instanceof ApprovalRequestError &&
        (error.status === 404 || error.status === 409)
      ) {
        // Another user may have resolved this request since the last poll.
        setDecisionError(`${error.message} Refreshing the inbox.`);
      } else {
        setDecisionError(
          error instanceof Error
            ? error.message
            : "Could not save your decision. Please try again.",
        );
      }
    } finally {
      action.current = null;
      if (mounted.current && !controller.signal.aborted) {
        setSubmitting(null);
        void refresh();
      }
    }
  }

  return (
    <>
      <Tooltip
        title={
          loadError ? "Approval inbox — unable to refresh" : "Approval inbox"
        }
      >
        <IconButton
          color="inherit"
          aria-label={`Approval inbox, ${approvals.length} pending${loadError ? ", unable to refresh" : ""}`}
          aria-haspopup="dialog"
          onClick={() => {
            setOpen(true);
            void refresh();
          }}
        >
          <Badge
            badgeContent={loadError ? "!" : approvals.length}
            color={loadError ? "warning" : "primary"}
            max={99}
          >
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path
                d="M4 4h16v16H4zM4 14h5l2 3h2l2-3h5M8 8h8M8 11h5"
                strokeLinejoin="round"
              />
            </svg>
          </Badge>
        </IconButton>
      </Tooltip>
      <Dialog
        open={open}
        onClose={() => {
          if (!submitting) setOpen(false);
        }}
        maxWidth="sm"
        fullWidth
        aria-labelledby="approval-inbox-title"
      >
        <DialogTitle id="approval-inbox-title">
          Approval inbox{" "}
          <Chip label={approvals.length} size="small" sx={{ ml: 1 }} />
        </DialogTitle>
        <DialogContent dividers aria-busy={Boolean(submitting)}>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Review suggested changes to your events.
            </Typography>
            {loadError && (
              <Alert
                severity="warning"
                action={
                  <Button color="inherit" onClick={() => void refresh()}>
                    Retry
                  </Button>
                }
              >
                {loadError}
              </Alert>
            )}
            {decisionError && <Alert severity="error">{decisionError}</Alert>}
            {notice && (
              <Alert severity="success" role="status">
                {notice}
              </Alert>
            )}
            {!loaded && !loadError && (
              <Box
                role="status"
                sx={{ display: "flex", alignItems: "center", gap: 1 }}
              >
                <CircularProgress size={18} />
                Loading approvals…
              </Box>
            )}
            {loaded && !loadError && approvals.length === 0 && (
              <Box sx={{ py: 4, textAlign: "center" }}>
                <Typography variant="h6">You’re all caught up</Typography>
                <Typography color="text.secondary">
                  No pending approvals.
                </Typography>
              </Box>
            )}
            {approvals.map((approval) => (
              <Box
                key={approval.id}
                component="article"
                sx={{
                  p: 2,
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                }}
              >
                <Typography variant="overline" color="text.secondary">
                  {approval.event.name}
                </Typography>
                <Typography component="h3" variant="h6">
                  {approval.title}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  {approval.description}
                </Typography>
                {approval.event.tag.length > 0 && (
                  <Stack
                    direction="row"
                    useFlexGap
                    spacing={1}
                    sx={{ mt: 1, flexWrap: "wrap" }}
                  >
                    {approval.event.tag.map((tag) => (
                      <Chip
                        key={tag}
                        label={tag}
                        size="small"
                        variant="outlined"
                      />
                    ))}
                  </Stack>
                )}
                {Object.keys(approval.context).length > 0 && (
                  <Box
                    component="dl"
                    sx={{
                      my: 2,
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 1,
                      fontSize: 13,
                    }}
                  >
                    {Object.entries(approval.context).map(([key, value]) => (
                      <Box key={key} sx={{ minWidth: 0 }}>
                        <Typography
                          component="dt"
                          variant="caption"
                          color="text.secondary"
                        >
                          {contextLabels[key] ??
                            key
                              .replace(/([a-z])([A-Z])/g, "$1 $2")
                              .replaceAll("_", " ")}
                        </Typography>
                        <Box
                          component="dd"
                          sx={{ m: 0, overflowWrap: "anywhere" }}
                        >
                          {value === null
                            ? "—"
                            : typeof value === "object"
                              ? JSON.stringify(value)
                              : String(value)}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}
                <Typography variant="caption" color="text.secondary">
                  Suggested {new Date(approval.createdAt).toLocaleString()}.
                  Context reflects the time of the suggestion.
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mt: 2, justifyContent: "flex-end" }}
                >
                  <Button
                    variant="outlined"
                    color="inherit"
                    disabled={Boolean(submitting)}
                    onClick={() => void decide(approval, "reject")}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="contained"
                    disabled={Boolean(submitting)}
                    onClick={() => void decide(approval, "approve")}
                  >
                    {submitting === approval.id ? "Saving…" : "Approve"}
                  </Button>
                </Stack>
              </Box>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={Boolean(submitting)} onClick={() => setOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
