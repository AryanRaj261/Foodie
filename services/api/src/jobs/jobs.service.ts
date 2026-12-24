import { Injectable } from "@nestjs/common";
@Injectable()
export class JobsService { enqueue(name: string, payload: unknown) { return { id: `job_${Date.now()}`, name, payload, queued: true, provider: "local-demo" }; } }
