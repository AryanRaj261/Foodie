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

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { json?: unknown } = {},
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const { json, headers, ...rest } = options;
  const finalHeaders = new Headers(headers);
  if (json !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: finalHeaders,
    credentials: "include",
    ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    const msg = payload?.error?.message || `Request failed (${response.status})`;
    throw new ApiError(response.status, msg, payload?.error?.code, payload?.error?.details);
  }
  return { data: payload.data as T, meta: payload.meta };
}
