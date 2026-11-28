import { Transform } from "class-transformer";
import {
  IsDefined,
  IsEmail,
  IsString,
  Length,
  MaxLength,
} from "class-validator";

const trimText = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class CreateUserDto {
  @IsDefined()
  @Transform(trimText)
  @IsString()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Length(1, 100)
  firstName!: string;

  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Length(1, 100)
  lastName!: string;

  // Preserve the supplied password exactly; credential encoding happens in the service.
  @IsDefined()
  @IsString()
  @Length(15, 128)
  password!: string;
}
