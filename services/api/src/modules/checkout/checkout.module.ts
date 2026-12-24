import { Module } from "@nestjs/common";
import { CheckoutController } from "./checkout.controller";
import { CheckoutGuard } from "./guards/checkout.guard";
import { CheckoutRepository } from "./checkout.repository";
import { CheckoutService } from "./checkout.service";
@Module({controllers:[CheckoutController],providers:[CheckoutService,CheckoutRepository,CheckoutGuard],exports:[CheckoutService]}) export class CheckoutModule {}
