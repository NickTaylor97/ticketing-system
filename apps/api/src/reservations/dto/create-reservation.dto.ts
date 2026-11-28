import { Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsObject,
  ValidateNested,
} from "class-validator";
import { ReservationPoolDto } from "./reservation-pool.dto";

export class CreateReservationDto {
  @IsDefined()
  @IsArray()
  @ArrayMinSize(1)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => ReservationPoolDto)
  items!: ReservationPoolDto[];
}
