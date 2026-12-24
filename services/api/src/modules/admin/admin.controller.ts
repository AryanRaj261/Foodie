import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateAdminDto } from "./dto/create-admin.dto";
import { AdminGuard } from "./guards/admin.guard";
import { AdminService } from "./admin.service";
@Controller("api/v1/admin") @UseGuards(AdminGuard) export class AdminController { constructor(private readonly service:AdminService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateAdminDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
