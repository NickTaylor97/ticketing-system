import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { createHash } from "node:crypto";
import { DataSource, EntityManager } from "typeorm";
import {
  IdempotencyRepository,
  type IdempotencyScope,
} from "./repository/idempotency.repository";

export type IdempotencyInput = IdempotencyScope & { request: object };

@Injectable()
export class IdempotencyService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly idempotencyRepository: IdempotencyRepository,
  ) {}

  execute<T>(
    input: IdempotencyInput,
    action: (tx: EntityManager) => Promise<T>,
  ): Promise<T> {
    const { request, ...scope } = input;
    const requestHash = this.hashRequest(request);

    return this.db.transaction("READ COMMITTED", async (tx) => {
      const claimed = await this.idempotencyRepository.tryCreate(tx, {
        ...scope,
        requestHash,
      });
      if (claimed) return action(tx);

      const existing = await this.idempotencyRepository.findByKey(tx, scope);
      if (!existing) {
        throw new ServiceUnavailableException({
          code: "IDEMPOTENCY_RETRY_REQUIRED",
          message:
            "Could not verify the previous request. Retry with the same key.",
        });
      }
      if (existing.requestHash !== requestHash) {
        throw new ConflictException({
          code: "IDEMPOTENCY_KEY_REUSED",
          message:
            "This idempotency key was already used with a different request.",
        });
      }
      throw new ConflictException({
        code: "ALREADY_PROCESSED",
        message: "This request has already been processed.",
      });
    });
  }

  private hashRequest(request: object): string {
    // Object property order does not change the request's meaning.
    const serialized = JSON.stringify(request, (_key, value: unknown) =>
      value !== null && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.entries(value).sort(([a], [b]) =>
              a < b ? -1 : a > b ? 1 : 0,
            ),
          )
        : value,
    );
    return createHash("sha256").update(serialized).digest("hex");
  }
}
