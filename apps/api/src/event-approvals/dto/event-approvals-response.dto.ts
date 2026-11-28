import type { EventApproval } from "../../db/entities/event-approval.entity";
import type { Event } from "../../db/entities/event.entity";

export interface EventApprovalResponseDto {
  id: string;
  type: EventApproval["type"];
  status: EventApproval["status"];
  event: Pick<Event, "id" | "name" | "tag">;
  title: string;
  description: string;
  // Inventory snapshot at suggestion time, not live availability.
  context: Record<string, unknown>;
  // Dates are serialized as ISO 8601 strings in API responses.
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
}

export interface EventApprovalsResponseDto {
  approvals: EventApprovalResponseDto[];
}
