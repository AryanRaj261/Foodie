import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateNotificationsDto } from "./dto/create-notifications.dto";
import { NotificationsGuard } from "./guards/notifications.guard";
import { NotificationsService } from "./notifications.service";
@Controller("api/v1/notifications") @UseGuards(NotificationsGuard) export class NotificationsController { constructor(private readonly service:NotificationsService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateNotificationsDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
