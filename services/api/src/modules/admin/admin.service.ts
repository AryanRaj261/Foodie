import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { AdminRepository } from "./admin.repository";
@Injectable() export class AdminService extends FeatureService { constructor(repository:AdminRepository){super(repository)} }
