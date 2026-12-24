import { Module } from "@nestjs/common";
import { InventoryController } from "./inventory.controller";
import { InventoryGuard } from "./guards/inventory.guard";
import { InventoryRepository } from "./inventory.repository";
import { InventoryService } from "./inventory.service";
@Module({controllers:[InventoryController],providers:[InventoryService,InventoryRepository,InventoryGuard],exports:[InventoryService]}) export class InventoryModule {}
