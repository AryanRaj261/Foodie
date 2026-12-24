import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { LoyaltyRepository } from "./loyalty.repository";
@Injectable() export class LoyaltyService extends FeatureService { constructor(repository:LoyaltyRepository){super(repository)} }
