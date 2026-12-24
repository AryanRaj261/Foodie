import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { RestaurantsRepository } from "./restaurants.repository";
@Injectable() export class RestaurantsService extends FeatureService { constructor(repository:RestaurantsRepository){super(repository)} }
