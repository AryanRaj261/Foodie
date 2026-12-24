import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { FavouritesRepository } from "./favourites.repository";
@Injectable() export class FavouritesService extends FeatureService { constructor(repository:FavouritesRepository){super(repository)} }
