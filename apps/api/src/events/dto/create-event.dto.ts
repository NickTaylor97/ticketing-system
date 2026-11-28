import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsIn,
  IsInt,
  IsISO8601,
  IsObject,
  IsString,
  IsTimeZone,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import { eventCategories } from "../event-categories";

const localDateTimePattern = /^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const trimText = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class CreateTicketTypeDto {
  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Length(1, 100)
  name!: string;

  // Decimal NZD amount, sent as a string to preserve exact cents.
  @IsDefined()
  @IsString()
  @Matches(/^(0|[1-9]\d{0,6})(\.\d{1,2})?$/)
  price!: string;

  @IsDefined()
  @IsString()
  @Matches(localDateTimePattern)
  @IsISO8601({ strict: true, strictSeparator: true })
  salesOpenAtLocal!: string;
}

export class CreateInventoryPoolDto {
  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Length(1, 100)
  name!: string;

  @IsDefined()
  @IsIn(["unallocated", "allocated"])
  allocationType!: "unallocated" | "allocated";

  @IsDefined()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  capacity!: number;

  @IsDefined()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ArrayUnique(
    (ticket: CreateTicketTypeDto | null) =>
      typeof ticket?.name === "string"
        ? ticket.name.trim().toLowerCase()
        : ticket,
    { message: "Each ticket type within a pool needs a different name." },
  )
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateTicketTypeDto)
  ticketTypes!: CreateTicketTypeDto[];
}

export class CreateEventDto {
  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Length(1, 200)
  title!: string;

  @IsDefined()
  @Transform(trimText)
  @IsString()
  @IsIn(eventCategories)
  category!: string;

  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Matches(localDateTimePattern)
  @IsISO8601({ strict: true, strictSeparator: true })
  startsAtLocal!: string;

  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Length(1, 100)
  @Matches(/^(?![+-])/, {
    message: "timeZone must be a named timezone, not a UTC offset.",
  })
  @IsTimeZone()
  timeZone!: string;

  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Length(1, 300)
  venue!: string;

  @IsDefined()
  @Transform(trimText)
  @IsString()
  @Length(1, 5000)
  description!: string;

  @IsDefined()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ArrayUnique(
    (pool: CreateInventoryPoolDto | null) =>
      typeof pool?.name === "string" ? pool.name.trim().toLowerCase() : pool,
    { message: "Each inventory pool needs a different name." },
  )
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateInventoryPoolDto)
  inventoryPools!: CreateInventoryPoolDto[];
}
