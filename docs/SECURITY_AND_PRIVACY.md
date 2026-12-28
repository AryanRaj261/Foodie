# FoodieHub Security Review (OWASP Top 10) & Data Privacy Policy

## 1. OWASP Top 10 Control Matrix

| OWASP Category | FoodieHub Controls & Verification |
| --- | --- |
| **A01 Broken Access Control** | Server-side `requireAuth` + `requireRole(...)` on every privileged REST route (`apps/api/src/middleware/auth.ts`); resource ownership checks on orders, restaurants, foods, addresses, invoices, and tickets; authenticated Socket.IO handshake + authorized `order:join` / `restaurant:join` rooms (`socket.service.ts`). |
| **A02 Cryptographic Failures** | Passwords hashed with `bcryptjs`; reset/verification/refresh tokens stored exclusively as SHA-256 hashes (`select: false`); timing-safe `crypto.timingSafeEqual` HMAC-SHA256 verification for Razorpay and Stripe webhooks (`config/razorpay.ts`); `HttpOnly`, `SameSite=Lax`, and `Secure` (prod) cookies. |
| **A03 Injection** | Zod strict input validation on all write endpoints (`validators/schemas.ts`); recursive `$` and `.` operator stripping + inline `<script>` stripping (`middleware/security.ts`); escaped RegExp queries; Mongoose `strictQuery: true`. |
| **A04 Insecure Design** | Server-authoritative cart/order/coupon/GST pricing (`utils/pricing.ts`); atomic conditional stock deduction preventing overselling (`order.service.ts`); 7-step order state machine (`orderStateMachine.ts`); idempotency keys on orders & webhooks; automatic refund compensation if payment captures after order cancellation. |
| **A05 Security Misconfiguration** | Helmet HTTP security headers; explicit CORS origin allowlist; startup guard rejecting `dev-only-` JWT secrets and missing `MONGODB_URI` when `NODE_ENV=production` (`config/env.ts`); safe 500 error masking in production (`middleware/error.ts`). |
| **A06 Vulnerable & Outdated Components** | Upgraded `multer` to `2.x`; automated `npm audit --omit=dev --audit-level=high` and Trivy filesystem + Docker container vulnerability scanning in `.github/workflows/ci.yml`. |
| **A07 Identification & Auth Failures** | Short-lived 15m access JWT + 7d rotating refresh sessions (`models/RefreshSession.ts`); **refresh token reuse detection** immediately revokes the entire token family and bumps `tokenVersion`; strict auth rate limiting (`authRateLimiter`). |
| **A08 Software & Data Integrity** | Never marks orders paid from client claims — requires verified Razorpay/Stripe HMAC signature or authenticated webhook; binary magic-byte header validation on image uploads (`middleware/upload.ts`) rejecting spoofed MIME extensions. |
| **A09 Security Logging & Monitoring** | Immutable admin & restaurant activity audit trail (`models/AuditLog.ts`, `services/audit.service.ts`); structured Pino JSON logs with secret/cookie/authorization redaction (`config/logger.ts`); correlation `X-Request-Id`, APM latency/error metrics (`/api/v1/metrics`), and Sentry error forwarding (`config/monitoring.ts`). |
| **A10 SSRF** | Server outbound HTTP calls restricted to fixed gateway APIs (`api.stripe.com`, Razorpay SDK, configured `SENTRY_DSN`); user-supplied image URLs are never fetched server-side. |

---

## 2. Data Privacy & Retention Policy (DPDP / GDPR Alignment)

- **Data Minimization:** Only required delivery contact fields and order snapshots are persisted; payment card/UPI credentials are never stored by FoodieHub (delegated to Razorpay/Stripe).
- **Log Redaction:** `password`, `authorization`, `cookie`, and `token` fields are automatically redacted in Pino structured logs.
- **User Rights (Self-Service APIs):**
  - **Right to Portability:** `GET /api/v1/auth/export-data` exports the user's profile, addresses, orders, reviews, loyalty ledger, and support tickets as JSON (also available in Customer Dashboard → Profile).
  - **Right to Erasure / Anonymization:** `DELETE /api/v1/auth/account` revokes all active sessions, deletes saved addresses, and anonymizes PII (`Deleted User` / anonymized email) while retaining anonymized GST tax invoices as mandated by Indian GST statutory retention laws.
- **Automated Retention Schedules:**
  - `RefreshSession` records expire automatically via MongoDB TTL index (`expiresAt`).
  - `AuditLog` entries auto-expire after **365 days** via MongoDB TTL index.
  - `Order` & `Payment` GST tax records are retained for **8 years** for statutory compliance.
