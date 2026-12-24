import { Module } from "@nestjs/common";
import { UsersController } from "./users.controller";
import { UsersGuard } from "./guards/users.guard";
import { UsersRepository } from "./users.repository";
import { UsersService } from "./users.service";
@Module({controllers:[UsersController],providers:[UsersService,UsersRepository,UsersGuard],exports:[UsersService]}) export class UsersModule {}
