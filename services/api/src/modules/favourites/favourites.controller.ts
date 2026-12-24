import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateFavouritesDto } from "./dto/create-favourites.dto";
import { FavouritesGuard } from "./guards/favourites.guard";
import { FavouritesService } from "./favourites.service";
@Controller("api/v1/favourites") @UseGuards(FavouritesGuard) export class FavouritesController { constructor(private readonly service:FavouritesService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateFavouritesDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
