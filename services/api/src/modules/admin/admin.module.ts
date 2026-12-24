import { Module } from "@nestjs/common";
import { AdminController } from "./admin.controller";
import { AdminGuard } from "./guards/admin.guard";
import { AdminRepository } from "./admin.repository";
import { AdminService } from "./admin.service";
@Module({controllers:[AdminController],providers:[AdminService,AdminRepository,AdminGuard],exports:[AdminService]}) export class AdminModule {}
