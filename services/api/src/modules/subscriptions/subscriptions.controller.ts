import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateSubscriptionsDto } from "./dto/create-subscriptions.dto";
import { SubscriptionsGuard } from "./guards/subscriptions.guard";
import { SubscriptionsService } from "./subscriptions.service";
@Controller("api/v1/subscriptions") @UseGuards(SubscriptionsGuard) export class SubscriptionsController { constructor(private readonly service:SubscriptionsService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateSubscriptionsDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
