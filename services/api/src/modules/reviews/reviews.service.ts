import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { ReviewsRepository } from "./reviews.repository";
@Injectable() export class ReviewsService extends FeatureService { constructor(repository:ReviewsRepository){super(repository)} }
