import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateLoyaltyDto } from "./dto/create-loyalty.dto";
import { LoyaltyGuard } from "./guards/loyalty.guard";
import { LoyaltyService } from "./loyalty.service";
@Controller("api/v1/loyalty") @UseGuards(LoyaltyGuard) export class LoyaltyController { constructor(private readonly service:LoyaltyService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateLoyaltyDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
