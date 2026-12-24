import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { PaymentsRepository } from "./payments.repository";
@Injectable() export class PaymentsService extends FeatureService { constructor(repository:PaymentsRepository){super(repository)} }
