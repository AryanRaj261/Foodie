export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:4000/api/v1";

export const SOCKET_BASE =
  process.env.NEXT_PUBLIC_SOCKET_URL?.replace(/\/$/, "") || "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, message: string, code = "API_ERROR", details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type ApiResult<T> = { data: T; meta?: Record<string, unknown> };

const CACHEABLE_GET_PREFIXES = ["/categories", "/banners", "/testimonials", "/restaurants", "/foods", "/coupons"];
const GET_CACHE_TTL_MS = 15_000;
const MAX_CLIENT_CACHE = 60;

const getCache = new Map<string, { expiresAt: number; value: ApiResult<unknown> }>();
const inflightGets = new Map<string, Promise<ApiResult<unknown>>>();

function isCacheablePublicGet(path: string, method: string, options: RequestInit): boolean {
  if (method !== "GET" || options.cache === "no-store" || options.signal) return false;
  return CACHEABLE_GET_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}?`) || path.startsWith(`${prefix}/`));
}

export function clearApiCache(): void {
  getCache.clear();
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { json?: unknown } = {},
): Promise<ApiResult<T>> {
  const { json, headers, ...rest } = options;
  const method = (rest.method || (json !== undefined ? "POST" : "GET")).toUpperCase();

  // Invalidate cached public GETs after any mutation so UI reflects writes immediately.
  if (method !== "GET") {
    getCache.clear();
  }

  const cacheable = isCacheablePublicGet(path, method, rest);
  if (cacheable) {
    const cached = getCache.get(path);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.value as ApiResult<T>;
    }
    const pending = inflightGets.get(path);
    if (pending) {
      return pending as Promise<ApiResult<T>>;
    }
  }

  const finalHeaders = new Headers(headers);
  if (json !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
  }

  const run = async (): Promise<ApiResult<T>> => {
    const response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      method,
      headers: finalHeaders,
      credentials: "include",
      ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.success) {
      const msg = payload?.error?.message || `Request failed (${response.status})`;
      throw new ApiError(response.status, msg, payload?.error?.code, payload?.error?.details);
    }
    const result: ApiResult<T> = { data: payload.data as T, meta: payload.meta };
    if (cacheable) {
      if (getCache.size >= MAX_CLIENT_CACHE) {
        const oldest = getCache.keys().next().value;
        if (oldest !== undefined) getCache.delete(oldest);
      }
      getCache.set(path, { expiresAt: Date.now() + GET_CACHE_TTL_MS, value: result });
    }
    return result;
  };

  if (!cacheable) return run();

  const promise = run().finally(() => {
    inflightGets.delete(path);
  });
  inflightGets.set(path, promise);
  return promise;
}
