import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateWalletDto } from "./dto/create-wallet.dto";
import { WalletGuard } from "./guards/wallet.guard";
import { WalletService } from "./wallet.service";
@Controller("api/v1/wallet") @UseGuards(WalletGuard) export class WalletController { constructor(private readonly service:WalletService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateWalletDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
