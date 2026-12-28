import crypto from "node:crypto";
import { NextFunction, Request, Response } from "express";
import { env } from "./env";
import { logger } from "./logger";

type RouteMetric = {
  count: number;
  errors: number;
  latenciesMs: number[];
};

const startedAt = Date.now();
const routeMetrics = new Map<string, RouteMetric>();
let totalRequests = 0;
let totalErrors = 0;

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Math.round(sorted[idx] * 10) / 10;
}

/**
 * Attaches X-Request-Id correlation header and collects per-route APM latency & error metrics.
 */
export function apmMiddleware(req: Request, res: Response, next: NextFunction) {
  const reqId = req.headers["x-request-id"]?.toString() || crypto.randomUUID();
  res.setHeader("X-Request-Id", reqId);
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    totalRequests += 1;
    const isError = res.statusCode >= 500;
    if (isError) totalErrors += 1;

    const routeKey = `${req.method} ${req.baseUrl}${req.route?.path ?? req.path}`;
    const existing = routeMetrics.get(routeKey) ?? { count: 0, errors: 0, latenciesMs: [] };
    existing.count += 1;
    if (isError) existing.errors += 1;
    existing.latenciesMs.push(durationMs);
    if (existing.latenciesMs.length > 200) existing.latenciesMs.shift();
    routeMetrics.set(routeKey, existing);

    if (!env.isTest) {
      logger.info(
        {
          reqId,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs * 10) / 10,
          userId: req.user?.id,
        },
        "http_request",
      );
    }
  });

  next();
}

/**
 * Error monitoring hook (forwards structured payloads to Sentry endpoint when SENTRY_DSN is configured).
 */
export function captureException(err: unknown, context?: Record<string, unknown>) {
  const message = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? err.stack : undefined;

  logger.error({ err: message, stack, ...context, sentryConfigured: Boolean(env.SENTRY_DSN) }, "captured_exception");

  // Non-blocking Sentry envelope dispatch if SENTRY_DSN is configured in production
  if (env.SENTRY_DSN && !env.isTest) {
    try {
      const parsed = new URL(env.SENTRY_DSN);
      const projectId = parsed.pathname.replace(/^\//, "");
      const key = parsed.username;
      const endpoint = `${parsed.protocol}//${parsed.host}/api/${projectId}/envelope/`;
      const eventId = crypto.randomUUID().replace(/-/g, "");
      const envelope = [
        JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString(), dsn: env.SENTRY_DSN }),
        JSON.stringify({ type: "event" }),
        JSON.stringify({
          event_id: eventId,
          level: "error",
          environment: env.NODE_ENV,
          message,
          extra: { stack, ...context },
        }),
      ].join("\n");

      void fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-sentry-envelope",
          "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${key}`,
        },
        body: envelope,
      }).catch(() => undefined);
    } catch {
      // Ignore malformed DSN
    }
  }
}

export function getApmMetricsSnapshot() {
  const routes: Record<string, { count: number; errors: number; p50Ms: number; p95Ms: number }> = {};
  for (const [k, v] of routeMetrics.entries()) {
    routes[k] = {
      count: v.count,
      errors: v.errors,
      p50Ms: percentile(v.latenciesMs, 50),
      p95Ms: percentile(v.latenciesMs, 95),
    };
  }
  const mem = process.memoryUsage();
  return {
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    totalRequests,
    totalErrors,
    errorRatePercent: totalRequests > 0 ? Math.round((totalErrors / totalRequests) * 10000) / 100 : 0,
    memoryMb: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
    },
    sentryConfigured: Boolean(env.SENTRY_DSN),
    routes,
  };
}

export function formatPrometheusMetrics(): string {
  const snap = getApmMetricsSnapshot();
  return [
    "# HELP foodiehub_http_requests_total Total HTTP requests processed",
    "# TYPE foodiehub_http_requests_total counter",
    `foodiehub_http_requests_total ${snap.totalRequests}`,
    "# HELP foodiehub_http_errors_total Total 5xx HTTP errors",
    "# TYPE foodiehub_http_errors_total counter",
    `foodiehub_http_errors_total ${snap.totalErrors}`,
    "# HELP foodiehub_process_uptime_seconds API process uptime in seconds",
    "# TYPE foodiehub_process_uptime_seconds gauge",
    `foodiehub_process_uptime_seconds ${snap.uptimeSeconds}`,
    "# HELP foodiehub_heap_used_mb Node.js heap used in MB",
    "# TYPE foodiehub_heap_used_mb gauge",
    `foodiehub_heap_used_mb ${snap.memoryMb.heapUsed}`,
  ].join("\n");
}
