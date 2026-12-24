import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { AiRepository } from "./ai.repository";
@Injectable() export class AiService extends FeatureService { constructor(repository:AiRepository){super(repository)} }
