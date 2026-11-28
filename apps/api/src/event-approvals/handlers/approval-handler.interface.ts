import { EntityManager } from "typeorm";
import { EventApproval } from "../../db/entities";
import { ApprovalType } from "../enum/approval-type.enum";

export interface ApprovalHandler {

    readonly type: ApprovalType;


  apply(tx: EntityManager, approval: EventApproval): Promise<void>;
}