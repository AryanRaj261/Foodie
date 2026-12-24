import { Module } from "@nestjs/common";
import { CartController } from "./cart.controller";
import { CartGuard } from "./guards/cart.guard";
import { CartRepository } from "./cart.repository";
import { CartService } from "./cart.service";
@Module({controllers:[CartController],providers:[CartService,CartRepository,CartGuard],exports:[CartService]}) export class CartModule {}
