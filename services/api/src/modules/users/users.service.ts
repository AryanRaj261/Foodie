import { Injectable } from "@nestjs/common";
import { FeatureService } from "../../common/utils/feature-resource";
import { UsersRepository } from "./users.repository";
@Injectable() export class UsersService extends FeatureService { constructor(repository:UsersRepository){super(repository)} }
