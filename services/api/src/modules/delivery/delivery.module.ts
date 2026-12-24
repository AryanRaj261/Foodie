import { Module } from "@nestjs/common";
import { DeliveryController } from "./delivery.controller";
import { DeliveryGuard } from "./guards/delivery.guard";
import { DeliveryRepository } from "./delivery.repository";
import { DeliveryService } from "./delivery.service";
@Module({controllers:[DeliveryController],providers:[DeliveryService,DeliveryRepository,DeliveryGuard],exports:[DeliveryService]}) export class DeliveryModule {}
