import { apiErrorMessage } from "./api-error.ts";
import { authenticatedFetch } from "./authenticated-fetch.ts";

export interface EventApprovalResponse {
  id: string;
  type: string;
  status: "pending" | "approved" | "rejected";
  event: { id: string; name: string; tag: string[] };
  title: string;
  description: string;
  context: Record<string, unknown>;
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
}

export class ApprovalRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function readResponse(response: Response): Promise<unknown> {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApprovalRequestError(
      apiErrorMessage(
        body,
        "Could not complete the approval request. Please try again.",
      ),
      response.status,
    );
  }
  return body;
}

function isApproval(value: unknown): value is EventApprovalResponse {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<EventApprovalResponse>;
  return (
    typeof item.id === "string" &&
    typeof item.type === "string" &&
    ["pending", "approved", "rejected"].includes(item.status ?? "") &&
    typeof item.title === "string" &&
    typeof item.description === "string" &&
    typeof item.createdAt === "string" &&
    !!item.event &&
    typeof item.event.id === "string" &&
    typeof item.event.name === "string" &&
    Array.isArray(item.event.tag) &&
    item.event.tag.every((tag) => typeof tag === "string") &&
    !!item.context &&
    typeof item.context === "object" &&
    !Array.isArray(item.context)
  );
}

export async function getPendingApprovals(
  signal?: AbortSignal,
): Promise<EventApprovalResponse[]> {
  const body = await readResponse(
    await authenticatedFetch("/api/event-approvals?status=pending", {
      signal,
      cache: "no-store",
    }),
  );
  if (
    !body ||
    typeof body !== "object" ||
    !("approvals" in body) ||
    !Array.isArray(body.approvals) ||
    !body.approvals.every(isApproval) ||
    body.approvals.some((approval) => approval.status !== "pending")
  ) {
    throw new Error("The server returned an unexpected approvals response.");
  }
  return body.approvals;
}

export async function resolveApproval(
  id: string,
  decision: "approve" | "reject",
  signal?: AbortSignal,
): Promise<EventApprovalResponse> {
  const body = await readResponse(
    await authenticatedFetch(
      `/api/event-approvals/${encodeURIComponent(id)}/${decision}`,
      { method: "POST", signal },
    ),
  );
  if (
    !isApproval(body) ||
    body.id !== id ||
    body.status !== (decision === "approve" ? "approved" : "rejected")
  ) {
    throw new Error(
      "Could not confirm the decision. Refresh the inbox before trying again.",
    );
  }
  return body;
}
