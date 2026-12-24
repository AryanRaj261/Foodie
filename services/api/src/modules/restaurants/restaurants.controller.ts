import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateRestaurantsDto } from "./dto/create-restaurants.dto";
import { RestaurantsGuard } from "./guards/restaurants.guard";
import { RestaurantsService } from "./restaurants.service";
@Controller("api/v1/restaurants") @UseGuards(RestaurantsGuard) export class RestaurantsController { constructor(private readonly service:RestaurantsService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateRestaurantsDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
