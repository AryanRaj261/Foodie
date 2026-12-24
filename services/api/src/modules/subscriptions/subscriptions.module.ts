import { Module } from "@nestjs/common";
import { SubscriptionsController } from "./subscriptions.controller";
import { SubscriptionsGuard } from "./guards/subscriptions.guard";
import { SubscriptionsRepository } from "./subscriptions.repository";
import { SubscriptionsService } from "./subscriptions.service";
@Module({controllers:[SubscriptionsController],providers:[SubscriptionsService,SubscriptionsRepository,SubscriptionsGuard],exports:[SubscriptionsService]}) export class SubscriptionsModule {}
