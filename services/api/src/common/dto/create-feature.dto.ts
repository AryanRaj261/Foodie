import { IsObject, IsOptional, IsString } from "class-validator";
export class CreateFeatureDto { @IsOptional() @IsString() label?: string; @IsOptional() @IsObject() metadata?: Record<string, unknown>; }
