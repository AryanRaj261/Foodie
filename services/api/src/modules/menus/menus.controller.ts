import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateMenusDto } from "./dto/create-menus.dto";
import { MenusGuard } from "./guards/menus.guard";
import { MenusService } from "./menus.service";
@Controller("api/v1/menus") @UseGuards(MenusGuard) export class MenusController { constructor(private readonly service:MenusService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateMenusDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
