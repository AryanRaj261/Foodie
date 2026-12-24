import { Body, Controller, Get, HttpCode, Param, Post, Req, UseGuards } from "@nestjs/common";
import { type DemoRole } from "../../common/types/demo-role";
import { OrderTransitionGuard } from "./guards/order-transition.guard";
import { CreateOrderDto } from "./dto/create-order.dto";
import { TransitionOrderDto } from "./dto/transition-order.dto";
import { OrdersService } from "./orders.service";
type HeaderRequest = { header(name: string): string | undefined };
@Controller("api/v1/orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Post() @HttpCode(201) create(@Body() body: CreateOrderDto, @Req() request: HeaderRequest) {
    const idempotencyKey = body.idempotencyKey ?? request.header("idempotency-key");
    return { data: this.orders.create({ ...body, idempotencyKey }), meta: { simulatedPersistence: true } };
  }
  @Get() list() { return { data: this.orders.list() }; }
  @Get(":id") find(@Param("id") id: string) { return { data: this.orders.get(id) }; }
  @Post(":id/transitions") @UseGuards(OrderTransitionGuard) transition(@Param("id") id: string, @Body() body: TransitionOrderDto, @Req() request: HeaderRequest) {
    const role = (request.header("x-demo-role") ?? "CUSTOMER") as DemoRole;
    return { data: this.orders.transition(id, body.status, role) };
  }
}
