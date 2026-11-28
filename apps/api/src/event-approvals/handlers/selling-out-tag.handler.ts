import { Injectable } from "@nestjs/common";
import { ApprovalHandler } from "./approval-handler.interface";
import { EntityManager } from "typeorm";
import { EventApproval } from "../../db/entities";
import { ApprovalType } from "../enum/approval-type.enum";

@Injectable()
export class SellingOutTagHandler implements ApprovalHandler {
  readonly type = ApprovalType.SellingOutTag;

  async apply(tx: EntityManager, approval: EventApproval): Promise<void> {
    await tx.query(
      `
    UPDATE events
    SET tag = array_append(COALESCE(tag, ARRAY[]::text[]), $2::text)
    WHERE id = $1
      AND NOT ($2::text = ANY(COALESCE(tag, ARRAY[]::text[])))
    `,
      [approval.eventId, "Selling out"],
    );
  }
}
