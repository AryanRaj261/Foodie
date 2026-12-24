import { IsIn } from "class-validator";
import { ORDER_STATES, type OrderState } from "../orders.types";
export class TransitionOrderDto { @IsIn(ORDER_STATES) status!: OrderState; }
