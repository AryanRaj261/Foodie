import { Module } from "@nestjs/common";
import { FavouritesController } from "./favourites.controller";
import { FavouritesGuard } from "./guards/favourites.guard";
import { FavouritesRepository } from "./favourites.repository";
import { FavouritesService } from "./favourites.service";
@Module({controllers:[FavouritesController],providers:[FavouritesService,FavouritesRepository,FavouritesGuard],exports:[FavouritesService]}) export class FavouritesModule {}
