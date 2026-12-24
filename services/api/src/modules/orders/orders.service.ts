import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { DemoRole } from "../../common/types/demo-role";
import { CreateOrderDto } from "./dto/create-order.dto";
import { OrdersRepository } from "./orders.repository";
import { actorCanTransition, allowedTransitions, type DemoOrder, type OrderState } from "./orders.types";
@Injectable()
export class OrdersService {
  constructor(private readonly repository: OrdersRepository) {}
  create(dto: CreateOrderDto): DemoOrder { if (dto.idempotencyKey) { const existing = this.repository.findByIdempotencyKey(dto.idempotencyKey); if (existing) return existing; } const id=`FD-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`; return this.repository.save({id,status:"CREATED",restaurantId:dto.restaurantId,customerId:"demo-customer",totalMinor:Math.max(0,Math.trunc(dto.totalMinor??0)),idempotencyKey:dto.idempotencyKey,history:[{status:"CREATED",at:new Date().toISOString(),actor:"SYSTEM"}]}); }
  list() { return this.repository.findAll(); }
  get(id:string) { const order=this.repository.findById(id); if(!order) throw new NotFoundException({code:"ORDER_NOT_FOUND",message:"No order exists with this ID in the local demo store."}); return order; }
  transition(id:string,next:OrderState,role:DemoRole) { const order=this.get(id); if(!allowedTransitions[order.status].includes(next)) throw new BadRequestException({code:"INVALID_ORDER_TRANSITION",message:`${order.status} cannot transition to ${next}.`}); if(!actorCanTransition[next]?.includes(role)) throw new ForbiddenException({code:"ROLE_CANNOT_TRANSITION",message:`${role} cannot set ${next}.`}); order.status=next; order.history.push({status:next,at:new Date().toISOString(),actor:role}); return this.repository.save(order); }
}
