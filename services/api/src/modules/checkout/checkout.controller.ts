import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateCheckoutDto } from "./dto/create-checkout.dto";
import { CheckoutGuard } from "./guards/checkout.guard";
import { CheckoutService } from "./checkout.service";
@Controller("api/v1/checkout") @UseGuards(CheckoutGuard) export class CheckoutController { constructor(private readonly service:CheckoutService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateCheckoutDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
