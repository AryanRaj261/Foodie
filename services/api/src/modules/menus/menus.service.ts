import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { MenusRepository } from "./menus.repository";
@Injectable() export class MenusService extends FeatureService { constructor(repository:MenusRepository){super(repository)} }
