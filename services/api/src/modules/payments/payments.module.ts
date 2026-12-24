import { Module } from "@nestjs/common";
import { PaymentsController } from "./payments.controller";
import { PaymentsGuard } from "./guards/payments.guard";
import { PaymentsRepository } from "./payments.repository";
import { PaymentsService } from "./payments.service";
@Module({controllers:[PaymentsController],providers:[PaymentsService,PaymentsRepository,PaymentsGuard],exports:[PaymentsService]}) export class PaymentsModule {}
