import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { WalletRepository } from "./wallet.repository";
@Injectable() export class WalletService extends FeatureService { constructor(repository:WalletRepository){super(repository)} }
