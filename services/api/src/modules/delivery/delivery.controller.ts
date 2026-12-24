import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateDeliveryDto } from "./dto/create-delivery.dto";
import { DeliveryGuard } from "./guards/delivery.guard";
import { DeliveryService } from "./delivery.service";
@Controller("api/v1/delivery") @UseGuards(DeliveryGuard) export class DeliveryController { constructor(private readonly service:DeliveryService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateDeliveryDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
