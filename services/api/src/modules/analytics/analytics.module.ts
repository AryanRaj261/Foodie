import { Module } from "@nestjs/common";
import { AnalyticsController } from "./analytics.controller";
import { AnalyticsGuard } from "./guards/analytics.guard";
import { AnalyticsRepository } from "./analytics.repository";
import { AnalyticsService } from "./analytics.service";
@Module({controllers:[AnalyticsController],providers:[AnalyticsService,AnalyticsRepository,AnalyticsGuard],exports:[AnalyticsService]}) export class AnalyticsModule {}
