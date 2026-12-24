import { Module } from "@nestjs/common";
import { SearchController } from "./search.controller";
import { SearchGuard } from "./guards/search.guard";
import { SearchRepository } from "./search.repository";
import { SearchService } from "./search.service";
@Module({controllers:[SearchController],providers:[SearchService,SearchRepository,SearchGuard],exports:[SearchService]}) export class SearchModule {}
