import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateSupportDto } from "./dto/create-support.dto";
import { SupportGuard } from "./guards/support.guard";
import { SupportService } from "./support.service";
@Controller("api/v1/support") @UseGuards(SupportGuard) export class SupportController { constructor(private readonly service:SupportService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateSupportDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
