import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EventApproval } from "../db/entities";
import { EventApprovalsController } from "./event-approvals.controller";
import { EventApprovalsService } from "./event-approvals.service";
import { EventApprovalsRepository } from "./repository/event-approvals.repository";
import { SellingOutTagHandler } from "./handlers/selling-out-tag.handler";

@Module({
  imports: [TypeOrmModule.forFeature([EventApproval])],
  controllers: [EventApprovalsController],
  providers: [
    EventApprovalsService,
    EventApprovalsRepository,
    SellingOutTagHandler,
  ],
})
export class EventApprovalsModule {}
