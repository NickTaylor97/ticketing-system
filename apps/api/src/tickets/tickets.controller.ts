import {
  Controller,
  Get,
  Headers,
  Header,
  ParseUUIDPipe,
  UnauthorizedException,
} from "@nestjs/common";
import { TicketsService } from "./tickets.service";

@Controller("tickets")
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get("mine")
  @Header("Cache-Control", "private, no-store")
  async findMine(@Headers("x-user-id") userId?: string) {
    if (!userId)
      throw new UnauthorizedException("Log in to view your tickets.");
    await new ParseUUIDPipe().transform(userId, {
      type: "custom",
      data: "x-user-id",
    });
    return this.ticketsService.findMine(userId);
  }
}
