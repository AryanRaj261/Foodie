import { Module } from "@nestjs/common";
import { LoyaltyController } from "./loyalty.controller";
import { LoyaltyGuard } from "./guards/loyalty.guard";
import { LoyaltyRepository } from "./loyalty.repository";
import { LoyaltyService } from "./loyalty.service";
@Module({controllers:[LoyaltyController],providers:[LoyaltyService,LoyaltyRepository,LoyaltyGuard],exports:[LoyaltyService]}) export class LoyaltyModule {}
