import { Module } from "@nestjs/common";
import { CouponsController } from "./coupons.controller";
import { CouponsGuard } from "./guards/coupons.guard";
import { CouponsRepository } from "./coupons.repository";
import { CouponsService } from "./coupons.service";
@Module({controllers:[CouponsController],providers:[CouponsService,CouponsRepository,CouponsGuard],exports:[CouponsService]}) export class CouponsModule {}
