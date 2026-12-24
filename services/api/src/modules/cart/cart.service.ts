import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { CartRepository } from "./cart.repository";
@Injectable() export class CartService extends FeatureService { constructor(repository:CartRepository){super(repository)} }
