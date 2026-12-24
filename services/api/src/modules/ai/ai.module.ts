import { Module } from "@nestjs/common";
import { AiController } from "./ai.controller";
import { AiGuard } from "./guards/ai.guard";
import { AiRepository } from "./ai.repository";
import { AiService } from "./ai.service";
@Module({controllers:[AiController],providers:[AiService,AiRepository,AiGuard],exports:[AiService]}) export class AiModule {}
