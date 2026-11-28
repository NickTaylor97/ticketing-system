import { Module } from "@nestjs/common";
import { ReservationsController } from "./reservations.controller";
import { ReservationsService } from "./reservations.service";
import { ReservationsRepository } from "./repository/reservations.repository";

import { IdempotencyModule } from "../idempotency/idempotency.module";

@Module({
  imports: [IdempotencyModule],
  controllers: [ReservationsController],
  providers: [ReservationsService, ReservationsRepository],
})
export class ReservationsModule {}
