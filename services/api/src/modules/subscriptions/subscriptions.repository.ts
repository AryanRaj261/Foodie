import { Injectable } from "@nestjs/common";
import { FeatureRepository } from "../../common/utils/feature-resource";
@Injectable() export class SubscriptionsRepository extends FeatureRepository {}
