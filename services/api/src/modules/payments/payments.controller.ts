import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreatePaymentsDto } from "./dto/create-payments.dto";
import { PaymentsGuard } from "./guards/payments.guard";
import { PaymentsService } from "./payments.service";
@Controller("api/v1/payments") @UseGuards(PaymentsGuard) export class PaymentsController { constructor(private readonly service:PaymentsService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreatePaymentsDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
