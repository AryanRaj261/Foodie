export function paginationMeta(total: number, limit = 50) { return { total, limit, hasMore: total > limit }; }
