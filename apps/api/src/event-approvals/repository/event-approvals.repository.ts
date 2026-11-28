import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { EntityManager, Repository } from "typeorm";
import { EventApproval } from "../../db/entities";

@Injectable()
export class EventApprovalsRepository {
  constructor(
    @InjectRepository(EventApproval)
    private readonly approvals: Repository<EventApproval>,
  ) {}

  approve(
    id: string,
    userId: string,
    apply: (tx: EntityManager, approval: EventApproval) => Promise<void>,
  ): Promise<EventApproval> {
    return this.approvals.manager.transaction(async (tx) => {
      const approval = await this.findForUpdate(tx, id);
      if (!approval) {
        throw new NotFoundException("Approval not found.");
      }
      if (approval.status !== "pending") {
        throw new ConflictException("This approval has already been resolved.");
      }

      await apply(tx, approval);
      return this.markResolved(tx, id, userId, "approved");
    });
  }

  reject(id: string, userId: string): Promise<EventApproval> {
    return this.approvals.manager.transaction(async (tx) => {
      const approval = await this.findForUpdate(tx, id);
      if (!approval) {
        throw new NotFoundException("Approval not found.");
      }
      if (approval.status !== "pending") {
        throw new ConflictException("This approval has already been resolved.");
      }

      return this.markResolved(tx, id, userId, "rejected");
    });
  }

  private findForUpdate(
    tx: EntityManager,
    id: string,
  ): Promise<EventApproval | null> {
    return tx.getRepository(EventApproval).findOne({
      where: { id },
      lock: { mode: "pessimistic_write" },
    });
  }

  private async markResolved(
    tx: EntityManager,
    id: string,
    userId: string,
    status: "approved" | "rejected",
  ): Promise<EventApproval> {
    const approvals = tx.getRepository(EventApproval);
    await approvals.update(id, {
      status,
      resolvedBy: userId,
      resolvedAt: () => "clock_timestamp()",
    });
    return approvals.findOneOrFail({
      where: { id },
      relations: { event: true },
    });
  }

  findByStatus(
    status: EventApproval["status"] | "all" = "pending",
  ): Promise<EventApproval[]> {
    return this.approvals.find({
      where: status === "all" ? {} : { status },
      relations: { event: true },
      order: { createdAt: "DESC", id: "DESC" },
    });
  }
}
