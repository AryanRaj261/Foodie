import { Module } from "@nestjs/common";
import { TrackingController } from "./tracking.controller";
import { TrackingGuard } from "./guards/tracking.guard";
import { TrackingRepository } from "./tracking.repository";
import { TrackingService } from "./tracking.service";
@Module({controllers:[TrackingController],providers:[TrackingService,TrackingRepository,TrackingGuard],exports:[TrackingService]}) export class TrackingModule {}
