export type DemoRecord = { id: string; createdAt: string; updatedAt: string; [key: string]: unknown };
export class InMemoryRepository<T extends DemoRecord> {
  protected readonly records = new Map<string, T>();
  list(): T[] { return [...this.records.values()]; }
  get(id: string): T | undefined { return this.records.get(id); }
  create(input: Omit<T, "id" | "createdAt" | "updatedAt">): T { const now = new Date().toISOString(); const record = { ...input, id: `demo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, createdAt: now, updatedAt: now } as T; this.records.set(record.id, record); return record; }
  update(id: string, patch: Partial<T>): T | undefined { const record = this.records.get(id); if (!record) return undefined; const next = { ...record, ...patch, id, updatedAt: new Date().toISOString() }; this.records.set(id, next); return next; }
}
