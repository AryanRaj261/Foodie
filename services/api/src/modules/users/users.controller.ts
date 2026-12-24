import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateUsersDto } from "./dto/create-users.dto";
import { UsersGuard } from "./guards/users.guard";
import { UsersService } from "./users.service";
@Controller("api/v1/users") @UseGuards(UsersGuard) export class UsersController { constructor(private readonly service:UsersService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateUsersDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
