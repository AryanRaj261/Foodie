import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateAiDto } from "./dto/create-ai.dto";
import { AiGuard } from "./guards/ai.guard";
import { AiService } from "./ai.service";
@Controller("api/v1/ai") @UseGuards(AiGuard) export class AiController { constructor(private readonly service:AiService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateAiDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
