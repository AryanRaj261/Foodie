import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateTrackingDto } from "./dto/create-tracking.dto";
import { TrackingGuard } from "./guards/tracking.guard";
import { TrackingService } from "./tracking.service";
@Controller("api/v1/tracking") @UseGuards(TrackingGuard) export class TrackingController { constructor(private readonly service:TrackingService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateTrackingDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
