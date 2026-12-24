import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateAnalyticsDto } from "./dto/create-analytics.dto";
import { AnalyticsGuard } from "./guards/analytics.guard";
import { AnalyticsService } from "./analytics.service";
@Controller("api/v1/analytics") @UseGuards(AnalyticsGuard) export class AnalyticsController { constructor(private readonly service:AnalyticsService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateAnalyticsDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
