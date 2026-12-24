import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateCouponsDto } from "./dto/create-coupons.dto";
import { CouponsGuard } from "./guards/coupons.guard";
import { CouponsService } from "./coupons.service";
@Controller("api/v1/coupons") @UseGuards(CouponsGuard) export class CouponsController { constructor(private readonly service:CouponsService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateCouponsDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
