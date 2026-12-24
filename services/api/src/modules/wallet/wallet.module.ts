import { Module } from "@nestjs/common";
import { WalletController } from "./wallet.controller";
import { WalletGuard } from "./guards/wallet.guard";
import { WalletRepository } from "./wallet.repository";
import { WalletService } from "./wallet.service";
@Module({controllers:[WalletController],providers:[WalletService,WalletRepository,WalletGuard],exports:[WalletService]}) export class WalletModule {}
