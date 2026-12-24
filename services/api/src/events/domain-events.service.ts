import { Injectable } from "@nestjs/common";
@Injectable()
export class DomainEventsService { emit(name: string, payload: unknown) { return { name, payload, emittedAt: new Date().toISOString() }; } }
