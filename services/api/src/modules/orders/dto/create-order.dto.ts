import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";
export class CreateOrderDto { @IsArray() items!: unknown[]; @IsString() @IsNotEmpty() restaurantId!: string; @IsOptional() @IsInt() @Min(0) totalMinor?: number; @IsOptional() @IsString() @IsNotEmpty() idempotencyKey?: string; }
