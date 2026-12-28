#!/usr/bin/env node
/**
 * Zero-dependency peak-traffic load test runner for FoodieHub API.
 * Simulates distinct customer IPs per virtual user and tracks 2xx, 429 (rate-limited),
 * and 5xx/network errors separately.
 *
 * Usage:
 *   TARGET_URL=http://127.0.0.1:4000 CONCURRENCY=20 DURATION_SEC=10 node scripts/load-test.mjs
 */

const TARGET_URL = (process.env.TARGET_URL || "http://127.0.0.1:4000").replace(/\/$/, "");
const CONCURRENCY = Math.max(1, Number(process.env.CONCURRENCY || 20));
const DURATION_SEC = Math.max(1, Number(process.env.DURATION_SEC || 10));

const ENDPOINTS = [
  "/api/v1/health",
  "/api/v1/restaurants?limit=6",
  "/api/v1/foods?bestSeller=true&limit=8",
  "/api/v1/search/suggest?q=paneer",
  "/api/v1/restaurants/nearby?lat=12.9784&lng=77.6408&radiusKm=10",
  "/api/v1/feature-flags",
];

const latencies = [];
let okCount = 0;
let rateLimitedCount = 0;
let http5xxCount = 0;
let networkErrorCount = 0;
const endAt = Date.now() + DURATION_SEC * 1000;

async function worker(id) {
  let idx = id;
  const virtualIp = `10.10.${Math.floor(id / 250)}.${(id % 250) + 1}`;
  while (Date.now() < endAt) {
    const path = ENDPOINTS[idx % ENDPOINTS.length];
    idx += 1;
    const t0 = performance.now();
    try {
      const res = await fetch(`${TARGET_URL}${path}`, {
        headers: { "X-Forwarded-For": virtualIp },
      });
      await res.arrayBuffer();
      const ms = performance.now() - t0;
      latencies.push(ms);
      if (res.ok) okCount += 1;
      else if (res.status === 429) rateLimitedCount += 1;
      else if (res.status >= 500) http5xxCount += 1;
      else networkErrorCount += 1;
    } catch {
      networkErrorCount += 1;
    }
    await new Promise((r) => setTimeout(r, 5));
  }
}

function pct(sorted, p) {
  if (sorted.length === 0) return 0;
  return Math.round(sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] * 10) / 10;
}

const started = performance.now();
await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i)));
const elapsedSec = (performance.now() - started) / 1000;
const total = okCount + rateLimitedCount + http5xxCount + networkErrorCount;
const sorted = latencies.sort((a, b) => a - b);

const summary = {
  target: TARGET_URL,
  concurrency: CONCURRENCY,
  durationSeconds: Math.round(elapsedSec * 10) / 10,
  totalRequests: total,
  requestsPerSecond: Math.round((total / elapsedSec) * 10) / 10,
  success2xxCount: okCount,
  rateLimited429Count: rateLimitedCount,
  http5xxCount,
  networkErrorCount,
  serverErrorRatePercent: total > 0 ? Math.round((http5xxCount / total) * 10000) / 100 : 0,
  latencyMs: {
    p50: pct(sorted, 50),
    p95: pct(sorted, 95),
    p99: pct(sorted, 99),
  },
};

console.log(JSON.stringify(summary, null, 2));
if (http5xxCount > 0 || summary.success2xxCount === 0) {
  process.exit(1);
}
