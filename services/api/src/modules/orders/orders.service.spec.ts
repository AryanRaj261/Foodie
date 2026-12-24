import { OrdersRepository } from "./orders.repository";
import { OrdersService } from "./orders.service";
export function ordersServiceContract(){const service=new OrdersService(new OrdersRepository()); return service.create({restaurantId:"r_1",items:[],totalMinor:150}).status === "CREATED";}
