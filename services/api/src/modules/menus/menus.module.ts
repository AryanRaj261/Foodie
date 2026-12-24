import { Module } from "@nestjs/common";
import { MenusController } from "./menus.controller";
import { MenusGuard } from "./guards/menus.guard";
import { MenusRepository } from "./menus.repository";
import { MenusService } from "./menus.service";
@Module({controllers:[MenusController],providers:[MenusService,MenusRepository,MenusGuard],exports:[MenusService]}) export class MenusModule {}
