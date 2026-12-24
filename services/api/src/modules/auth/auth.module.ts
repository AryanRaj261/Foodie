import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthGuard } from "./guards/auth.guard";
import { AuthRepository } from "./auth.repository";
import { AuthService } from "./auth.service";
import { DemoStrategy } from "./strategies/demo.strategy";
@Module({controllers:[AuthController],providers:[AuthService,AuthRepository,AuthGuard,DemoStrategy],exports:[AuthService]}) export class AuthModule {}
