import http from "k6/http";
import { check, sleep } from "k6";

// Run with: k6 run -e TARGET_URL=https://staging-api.foodiehub.example.com scripts/k6-load-test.js
export const options = {
  stages: [
    { duration: "30s", target: 25 },  // Warm-up
    { duration: "1m", target: 100 },  // Peak dinner rush
    { duration: "30s", target: 0 },   // Ramp-down
  ],
  thresholds: {
    http_req_duration: ["p(95)<400", "p(99)<800"],
    http_req_failed: ["rate<0.01"],
  },
};

const BASE = __ENV.TARGET_URL || "http://127.0.0.1:4000";

export default function () {
  const r1 = http.get(`${BASE}/api/v1/restaurants?limit=6`);
  check(r1, { "restaurants 200": (r) => r.status === 200 });

  const r2 = http.get(`${BASE}/api/v1/foods?bestSeller=true&limit=8`);
  check(r2, { "foods 200": (r) => r.status === 200 });

  const r3 = http.get(`${BASE}/api/v1/search/suggest?q=pizza`);
  check(r3, { "suggest 200": (r) => r.status === 200 });

  const r4 = http.get(`${BASE}/api/v1/restaurants/nearby?lat=12.9784&lng=77.6408&radiusKm=10`);
  check(r4, { "nearby 200": (r) => r.status === 200 });

  sleep(0.5);
}
