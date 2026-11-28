import { Module } from "@nestjs/common";
import { IdempotencyService } from "./idempotency.service";
import { IdempotencyRepository } from "./repository/idempotency.repository";

@Module({
  providers: [IdempotencyService, IdempotencyRepository],
  exports: [IdempotencyService],
})
export class IdempotencyModule {}
