import type { InventoryPoolResponseDto } from "./inventory-pool-response.dto";

export interface EventResponseDto {
  id: string;
  title: string;
  category: string;
  startsAt: string;
  timeZone: string;
  venue: string;
  description: string;
  image: string;
  tag: string[];
  featured: boolean;
  inventoryPools: InventoryPoolResponseDto[];
}
