import { Injectable } from "@nestjs/common";
import type { DemoOrder } from "./orders.types";
@Injectable()
export class OrdersRepository { private readonly orders = new Map<string, DemoOrder>(); save(order: DemoOrder) { this.orders.set(order.id, order); return order; } findById(id: string) { return this.orders.get(id); } findByIdempotencyKey(key: string) { return [...this.orders.values()].find(order => order.idempotencyKey === key); } findAll() { return [...this.orders.values()]; } }
