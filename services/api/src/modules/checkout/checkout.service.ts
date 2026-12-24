import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { CheckoutRepository } from "./checkout.repository";
@Injectable() export class CheckoutService extends FeatureService { constructor(repository:CheckoutRepository){super(repository)} }
