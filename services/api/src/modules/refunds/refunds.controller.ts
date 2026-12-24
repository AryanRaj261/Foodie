import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateRefundsDto } from "./dto/create-refunds.dto";
import { RefundsGuard } from "./guards/refunds.guard";
import { RefundsService } from "./refunds.service";
@Controller("api/v1/refunds") @UseGuards(RefundsGuard) export class RefundsController { constructor(private readonly service:RefundsService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateRefundsDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
