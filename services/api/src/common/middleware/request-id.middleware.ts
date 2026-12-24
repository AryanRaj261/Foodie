import { Injectable, NestMiddleware } from "@nestjs/common";
import { randomUUID } from "node:crypto";

type RequestLike = { header(name: string): string | undefined };
type ResponseLike = { setHeader(name: string, value: string): void };
type Next = () => void;

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(request: RequestLike, response: ResponseLike, next: Next) {
    const id = request.header("x-request-id") ?? `req_${randomUUID()}`;
    response.setHeader("x-request-id", id);
    next();
  }
}
