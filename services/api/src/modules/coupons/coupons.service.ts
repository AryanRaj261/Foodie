import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { CouponsRepository } from "./coupons.repository";
@Injectable() export class CouponsService extends FeatureService { constructor(repository:CouponsRepository){super(repository)} }
