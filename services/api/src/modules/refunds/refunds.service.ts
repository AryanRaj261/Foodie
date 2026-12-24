import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { RefundsRepository } from "./refunds.repository";
@Injectable() export class RefundsService extends FeatureService { constructor(repository:RefundsRepository){super(repository)} }
