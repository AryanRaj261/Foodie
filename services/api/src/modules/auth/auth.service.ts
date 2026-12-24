import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { AuthRepository } from "./auth.repository";
@Injectable() export class AuthService extends FeatureService { constructor(repository:AuthRepository){super(repository)} }
