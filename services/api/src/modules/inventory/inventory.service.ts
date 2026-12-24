import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { InventoryRepository } from "./inventory.repository";
@Injectable() export class InventoryService extends FeatureService { constructor(repository:InventoryRepository){super(repository)} }
