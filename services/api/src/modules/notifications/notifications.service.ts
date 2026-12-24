import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { NotificationsRepository } from "./notifications.repository";
@Injectable() export class NotificationsService extends FeatureService { constructor(repository:NotificationsRepository){super(repository)} }
