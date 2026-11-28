import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { LoginUserDto } from "./dto/login-user.dto";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  createUser(@Body() dto: CreateUserDto) {
    return this.usersService.createUser(dto);
  }

  @Post("login")
  @HttpCode(200)
  login(@Body() dto: LoginUserDto) {
    return this.usersService.login(dto);
  }

  @Get(":userId")
  findOne(@Param("userId", ParseUUIDPipe) userId: string) {
    return this.usersService.findOne(userId);
  }
}
