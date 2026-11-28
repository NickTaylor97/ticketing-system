import {
  Controller,
  Body,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";

import { ReservationsService } from "./reservations.service";
import { CreateReservationDto } from "./dto/create-reservation.dto";

@Controller("events/:eventId/reservations")
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post(":reservationId/confirm")
  @HttpCode(200)
  confirm(
    @Param("eventId", ParseUUIDPipe) eventId: string,
    @Param("reservationId", ParseUUIDPipe) reservationId: string,
    @Headers("x-user-id") userId: string,
  ) {
    return this.reservationsService.confirm(eventId, reservationId, userId);
  }

  @Post()
  async create(
    @Param("eventId", ParseUUIDPipe) eventId: string,
    @Headers("x-user-id") userId: string,
    @Body() dto: CreateReservationDto,
    @Headers("idempotency-key") idempotencyKey: string,
  ) {
    const uuid = new ParseUUIDPipe();
    await uuid.transform(userId, { type: "custom", data: "x-user-id" });
    await uuid.transform(idempotencyKey, {
      type: "custom",
      data: "idempotency-key",
    });
    return this.reservationsService.create(
      eventId,
      userId,
      dto,
      idempotencyKey,
    );
  }
}
