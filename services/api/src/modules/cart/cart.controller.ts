import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateCartDto } from "./dto/create-cart.dto";
import { CartGuard } from "./guards/cart.guard";
import { CartService } from "./cart.service";
@Controller("api/v1/cart") @UseGuards(CartGuard) export class CartController { constructor(private readonly service:CartService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateCartDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
