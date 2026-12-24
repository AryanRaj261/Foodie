import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateInventoryDto } from "./dto/create-inventory.dto";
import { InventoryGuard } from "./guards/inventory.guard";
import { InventoryService } from "./inventory.service";
@Controller("api/v1/inventory") @UseGuards(InventoryGuard) export class InventoryController { constructor(private readonly service:InventoryService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateInventoryDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
