import { Module } from "@nestjs/common";
import { RefundsController } from "./refunds.controller";
import { RefundsGuard } from "./guards/refunds.guard";
import { RefundsRepository } from "./refunds.repository";
import { RefundsService } from "./refunds.service";
@Module({controllers:[RefundsController],providers:[RefundsService,RefundsRepository,RefundsGuard],exports:[RefundsService]}) export class RefundsModule {}
