import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { TrackingRepository } from "./tracking.repository";
@Injectable() export class TrackingService extends FeatureService { constructor(repository:TrackingRepository){super(repository)} }
