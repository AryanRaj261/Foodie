import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { AnalyticsRepository } from "./analytics.repository";
@Injectable() export class AnalyticsService extends FeatureService { constructor(repository:AnalyticsRepository){super(repository)} }
