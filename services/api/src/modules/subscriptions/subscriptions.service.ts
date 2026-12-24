import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { SubscriptionsRepository } from "./subscriptions.repository";
@Injectable() export class SubscriptionsService extends FeatureService { constructor(repository:SubscriptionsRepository){super(repository)} }
