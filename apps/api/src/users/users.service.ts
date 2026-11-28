import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Buffer } from "node:buffer";
import type { User } from "../db/entities";
import { UsersRepository } from "./users.repository";
import type { CreateUserDto } from "./dto/create-user.dto";
import type { UserResponseDto } from "./dto/user-response.dto";
import type { LoginUserDto } from "./dto/login-user.dto";

function isDuplicateEmail(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505" &&
    "constraint" in error &&
    error.constraint === "users_email_unique"
  );
}

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async login(dto: LoginUserDto): Promise<UserResponseDto> {
    // Demo only: knowing an existing email is sufficient to assume that identity.
    const user = await this.usersRepository.findByEmail(dto.email);
    if (!user)
      throw new UnauthorizedException(
        "No account found with this email. Sign up first.",
      );
    return this.toResponse(user);
  }

  async createUser(dto: CreateUserDto): Promise<UserResponseDto> {
    try {
      const user = await this.usersRepository.create({
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        // Proof of concept only: base64 is reversible, NOT a password hash.
        // Keep the existing column name until real password hashing is implemented.
        hashedPassword: Buffer.from(dto.password, "utf8").toString("base64"),
      });
      return this.toResponse(user);
    } catch (error) {
      const cause =
        typeof error === "object" && error !== null && "cause" in error
          ? error.cause
          : undefined;
      const driverError =
        typeof error === "object" && error !== null && "driverError" in error
          ? error.driverError
          : undefined;
      if (
        isDuplicateEmail(error) ||
        isDuplicateEmail(cause) ||
        isDuplicateEmail(driverError)
      ) {
        throw new ConflictException("A user with this email already exists.");
      }
      throw error;
    }
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return this.toResponse(user);
  }

  private toResponse(user: User): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
