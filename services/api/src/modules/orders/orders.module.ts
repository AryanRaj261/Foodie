import { Module } from "@nestjs/common";
import { OrdersController } from "./orders.controller";
import { OrdersRepository } from "./orders.repository";
import { OrdersService } from "./orders.service";
import { OrderTransitionGuard } from "./guards/order-transition.guard";
@Module({controllers:[OrdersController],providers:[OrdersService,OrdersRepository,OrderTransitionGuard],exports:[OrdersService]}) export class OrdersModule {}
