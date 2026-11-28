import { IsDefined, IsInt, IsUUID, Max, Min } from "class-validator";

export class ReservationPoolDto {
  @IsUUID("4")
  inventoryPoolId!: string;

  @IsDefined()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  quantity!: number;
}
