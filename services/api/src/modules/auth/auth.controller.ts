import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateAuthDto } from "./dto/create-auth.dto";
import { AuthGuard } from "./guards/auth.guard";
import { AuthService } from "./auth.service";
@Controller("api/v1/auth") @UseGuards(AuthGuard) export class AuthController { constructor(private readonly service:AuthService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateAuthDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
