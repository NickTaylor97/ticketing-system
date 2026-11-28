import { Injectable } from "@nestjs/common";
import { EntityManager } from "typeorm";
import { IdempotencyRequest } from "../../db/entities";

export type IdempotencyScope = Pick<
  IdempotencyRequest,
  "userId" | "eventId" | "operation" | "idempotencyKey"
>;

export type CreateIdempotencyRequest = IdempotencyScope &
  Pick<IdempotencyRequest, "requestHash">;

@Injectable()
export class IdempotencyRepository {
  // The caller must commit the claim and business changes in the same transaction.
  async tryCreate(
    tx: EntityManager,
    input: CreateIdempotencyRequest,
  ): Promise<boolean> {
    if (!tx.queryRunner?.isTransactionActive) {
      throw new Error("Idempotency claims require an active transaction.");
    }

    // Concurrent claims wait for the first transaction. Only scope/key conflicts
    // are ignored; invalid input and other database failures still propagate.
    const inserted: { id: string }[] = await tx.query(
      `INSERT INTO "idempotency_requests"
        ("user_id", "event_id", "operation", "idempotency_key", "request_hash")
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT ("user_id", "event_id", "operation", "idempotency_key")
       DO NOTHING
       RETURNING "id"`,
      [
        input.userId,
        input.eventId,
        input.operation,
        input.idempotencyKey,
        input.requestHash,
      ],
    );
    return inserted.length === 1;
  }

  findByKey(
    tx: EntityManager,
    scope: IdempotencyScope,
  ): Promise<IdempotencyRequest | null> {
    const { userId, eventId, operation, idempotencyKey } = scope;
    return tx.getRepository(IdempotencyRequest).findOneBy({
      userId,
      eventId,
      operation,
      idempotencyKey,
    });
  }
}
