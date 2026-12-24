import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { DeliveryRepository } from "./delivery.repository";
@Injectable() export class DeliveryService extends FeatureService { constructor(repository:DeliveryRepository){super(repository)} }
