import { Transform } from "class-transformer";
import { IsDefined, IsEmail, IsString, MaxLength } from "class-validator";

// Proof-of-concept login: identity lookup only, with no password verification.
export class LoginUserDto {
  @IsDefined()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  @IsEmail()
  @MaxLength(254)
  email!: string;
}
