import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CreateSearchDto } from "./dto/create-search.dto";
import { SearchGuard } from "./guards/search.guard";
import { SearchService } from "./search.service";
@Controller("api/v1/search") @UseGuards(SearchGuard) export class SearchController { constructor(private readonly service:SearchService){} @Get() list(){return {data:this.service.list(),meta:{persistence:"local-demo"}}} @Post() create(@Body() dto:CreateSearchDto){return {data:this.service.create(dto),meta:{persistence:"local-demo"}}} }
