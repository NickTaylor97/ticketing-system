import { Controller, Get, Module } from "@nestjs/common";
import { UsersModule } from "./users/users.module";
import { EventsModule } from "./events/events.module";
import { ReservationsModule } from "./reservations/reservations.module";
import { TypeOrmModule } from "@nestjs/typeorm";
import { databaseOptions } from "./db/database-options";
import { EventApprovalsModule } from "./event-approvals/event-approval.module";
import { TicketsModule } from "./tickets/tickets.module";

@Controller("health")
class HealthController {
  @Get()
  getHealth() {
    return { status: "ok", service: "ticketing-api" };
  }
}

@Module({
  imports: [
    TypeOrmModule.forRoot(databaseOptions),
    UsersModule,
    EventsModule,
    ReservationsModule,
    EventApprovalsModule,
    TicketsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
