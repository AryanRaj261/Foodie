import { Injectable } from "@nestjs/common";
@Injectable()
export class IntegrationsService { status() { return { payments: "mock", maps: "mock", notifications: "mock", mode: "local-demo" }; } }
