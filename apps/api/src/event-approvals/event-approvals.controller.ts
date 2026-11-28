import {
  Controller,
  DefaultValuePipe,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import { EventApprovalsService } from "./event-approvals.service";
import { ApprovalStatusEnum } from "./enum/approval-status.enum";

@Controller("event-approvals")
export class EventApprovalsController {
  constructor(private readonly eventApprovalsService: EventApprovalsService) {}

  @Post(":approvalId/approve")
  @HttpCode(200)
  async approve(
    @Param("approvalId", ParseUUIDPipe) approvalId: string,
    @Headers("x-user-id") userId: string,
  ) {
    await new ParseUUIDPipe().transform(userId, {
      type: "custom",
      data: "x-user-id",
    });
    return this.eventApprovalsService.handleApproval(approvalId, userId);
  }

  @Post(":approvalId/reject")
  @HttpCode(200)
  async reject(
    @Param("approvalId", ParseUUIDPipe) approvalId: string,
    @Headers("x-user-id") userId: string,
  ) {
    await new ParseUUIDPipe().transform(userId, {
      type: "custom",
      data: "x-user-id",
    });
    return this.eventApprovalsService.handleRejection(approvalId, userId);
  }

  @Get()
  findByStatus(
    @Query(
      "status",
      new DefaultValuePipe(ApprovalStatusEnum.Pending),
      new ParseEnumPipe(ApprovalStatusEnum),
    )
    status: ApprovalStatusEnum,
  ) {
    return this.eventApprovalsService.findByStatus(status);
  }
}
