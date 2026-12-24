import { Module } from "@nestjs/common";
import { SupportController } from "./support.controller";
import { SupportGuard } from "./guards/support.guard";
import { SupportRepository } from "./support.repository";
import { SupportService } from "./support.service";
@Module({controllers:[SupportController],providers:[SupportService,SupportRepository,SupportGuard],exports:[SupportService]}) export class SupportModule {}
