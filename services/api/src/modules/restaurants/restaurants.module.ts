import { Module } from "@nestjs/common";
import { RestaurantsController } from "./restaurants.controller";
import { RestaurantsGuard } from "./guards/restaurants.guard";
import { RestaurantsRepository } from "./restaurants.repository";
import { RestaurantsService } from "./restaurants.service";
@Module({controllers:[RestaurantsController],providers:[RestaurantsService,RestaurantsRepository,RestaurantsGuard],exports:[RestaurantsService]}) export class RestaurantsModule {}
