import { Injectable } from "@nestjs/common";
import { FeatureGuard } from "../../../common/utils/feature-resource";
@Injectable() export class NotificationsGuard extends FeatureGuard {}
