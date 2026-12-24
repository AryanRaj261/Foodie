import { Module } from "@nestjs/common";
import { ReviewsController } from "./reviews.controller";
import { ReviewsGuard } from "./guards/reviews.guard";
import { ReviewsRepository } from "./reviews.repository";
import { ReviewsService } from "./reviews.service";
@Module({controllers:[ReviewsController],providers:[ReviewsService,ReviewsRepository,ReviewsGuard],exports:[ReviewsService]}) export class ReviewsModule {}
