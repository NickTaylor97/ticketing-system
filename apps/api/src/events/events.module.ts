import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Event } from "../db/entities";
import { EventsController } from "./events.controller";
import { EventsService } from "./events.service";
import { EventsRepository } from "./repository/events.repository";

@Module({
  imports: [TypeOrmModule.forFeature([Event])],
  controllers: [EventsController],
  providers: [EventsService, EventsRepository],
})
export class EventsModule {}
