import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateReviewsDto } from "./dto/create-reviews.dto";
import { ReviewsGuard } from "./guards/reviews.guard";
import { ReviewsService } from "./reviews.service";
@Controller("api/v1/reviews") @UseGuards(ReviewsGuard) export class ReviewsController { constructor(private readonly service:ReviewsService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateReviewsDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
