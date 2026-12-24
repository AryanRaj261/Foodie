import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { SearchRepository } from "./search.repository";
@Injectable() export class SearchService extends FeatureService { constructor(repository:SearchRepository){super(repository)} }
