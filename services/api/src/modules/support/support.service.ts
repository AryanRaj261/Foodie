import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { SupportRepository } from "./support.repository";
@Injectable() export class SupportService extends FeatureService { constructor(repository:SupportRepository){super(repository)} }
