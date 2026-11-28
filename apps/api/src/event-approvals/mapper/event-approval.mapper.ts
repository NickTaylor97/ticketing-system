import type { EventApproval } from "../../db/entities/event-approval.entity";
import type {
  EventApprovalResponseDto,
  EventApprovalsResponseDto,
} from "../dto/event-approvals-response.dto";

// Requires the event relation to be loaded by the repository.
export function toEventApprovalResponseDto(
  approval: EventApproval,
): EventApprovalResponseDto {
  let title = "Review event change";
  let description = "Review the suggested change for this event.";

  if (approval.type === "selling_out_tag") {
    title = "Add a Selling out tag?";
    const { remaining, capacity } = approval.context;
    description =
      typeof remaining === "number" &&
      Number.isInteger(remaining) &&
      typeof capacity === "number" &&
      Number.isInteger(capacity) &&
      capacity > 0 &&
      remaining >= 0 &&
      remaining <= capacity
        ? `Only ${remaining} of ${capacity} tickets remained when this suggestion was created.`
        : "Add a Selling out tag to this event.";
  }

  return {
    id: approval.id,
    type: approval.type,
    status: approval.status,
    event: {
      id: approval.event.id,
      name: approval.event.name,
      tag: approval.event.tag,
    },
    title,
    description,
    context: approval.context,
    createdAt: approval.createdAt.toISOString(),
    resolvedAt: approval.resolvedAt?.toISOString() ?? null,
    resolvedBy: approval.resolvedBy,
  };
}

export function toEventApprovalsResponseDto(
  approvals: EventApproval[],
): EventApprovalsResponseDto {
  return { approvals: approvals.map(toEventApprovalResponseDto) };
}
