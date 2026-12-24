import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { InMemoryRepository, type DemoRecord } from "../../database/in-memory.repository";
export type FeatureRecord = DemoRecord & { label?: string; metadata?: Record<string, unknown> };
export class FeatureRepository extends InMemoryRepository<FeatureRecord> {}
export class FeatureService { constructor(protected readonly repository: FeatureRepository) {} list(){return this.repository.list()} create(input:{label?:string;metadata?:Record<string,unknown>}){return this.repository.create(input)} }
export class FeatureGuard implements CanActivate { canActivate(_context:ExecutionContext){return true} }
