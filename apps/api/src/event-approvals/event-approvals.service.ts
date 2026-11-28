import { ConflictException, Injectable } from "@nestjs/common";
import { ApprovalStatusEnum } from "./enum/approval-status.enum";
import {
  toEventApprovalResponseDto,
  toEventApprovalsResponseDto,
} from "./mapper/event-approval.mapper";
import type {
  EventApprovalResponseDto,
  EventApprovalsResponseDto,
} from "./dto/event-approvals-response.dto";
import { EventApprovalsRepository } from "./repository/event-approvals.repository";
import { SellingOutTagHandler } from "./handlers/selling-out-tag.handler";
import { ApprovalHandler } from "./handlers/approval-handler.interface";

@Injectable()
export class EventApprovalsService {
  private readonly handlers: Map<string, ApprovalHandler>;

  constructor(
    private readonly eventApprovalsRepository: EventApprovalsRepository,
    sellingOutTagHandler: SellingOutTagHandler,
  ) {
    this.handlers = new Map([
      [sellingOutTagHandler.type, sellingOutTagHandler],
    ]);
  }

  async findByStatus(
    status: ApprovalStatusEnum,
  ): Promise<EventApprovalsResponseDto> {
    const approvals = await this.eventApprovalsRepository.findByStatus(status);
    return toEventApprovalsResponseDto(approvals);
  }

  async handleApproval(
    approvalId: string,
    userId: string,
  ): Promise<EventApprovalResponseDto> {
    const resolved = await this.eventApprovalsRepository.approve(
      approvalId,
      userId,
      async (tx, approval) => {
        const handler = this.handlers.get(approval.type);
        if (!handler) {
          throw new ConflictException(
            `Approval type "${approval.type}" is not supported.`,
          );
        }
        await handler.apply(tx, approval);
      },
    );
    return toEventApprovalResponseDto(resolved);
  }

  async handleRejection(
    approvalId: string,
    userId: string,
  ): Promise<EventApprovalResponseDto> {
    const resolved = await this.eventApprovalsRepository.reject(
      approvalId,
      userId,
    );
    return toEventApprovalResponseDto(resolved);
  }
}
