# FoodieHub Operational Incident Response Runbook

## 1. Severity Levels & SLAs

| Severity | Definition | Initial Ack | Mitigation Target |
| --- | --- | --- | --- |
| **SEV-1 (Critical)** | Complete checkout/ordering outage, database unreachable, payment signature bypass, or data breach | 5 min | 30 min |
| **SEV-2 (High)** | Elevated 5xx rate (>2%), Razorpay/Stripe webhook failures, Redis/BullMQ queue backlog, or delivery dispatch stall | 15 min | 2 hours |
| **SEV-3 (Medium)** | Non-critical feature degradation (recommendations, promo banners, single kitchen sync) | 1 hour | Next business day |
| **SEV-4 (Low)** | Minor UI glitches or cosmetic issues | 24 hours | Planned sprint |

---

## 2. Rapid Triage Checklists

### A. Elevated 5xx Errors or High Latency
1. Inspect `GET /api/v1/health` (check `database.connected`, `cache`, `queue.deadLetter`).
2. Inspect `GET /api/v1/metrics` for per-route `p95Ms`, `errorRatePercent`, and `memoryMb.heapUsed`.
3. Filter centralized Pino logs by `statusCode>=500` and correlate via `X-Request-Id`.
4. If caused by a recent release, execute rollback (`docs/DEPLOYMENT_AND_DEVOPS.md`) or disable the offending feature flag in `/admin` → Security.

### B. Payment Webhook Failures / Unreconciled Orders
1. Run `GET /api/v1/admin/reconciliation` to identify any order/payment amount mismatches or missing ledger records.
2. Verify `RAZORPAY_WEBHOOK_SECRET` / `STRIPE_WEBHOOK_SECRET` matches the gateway dashboard.
3. Check Admin → Support Tickets for auto-generated `Auto-Refund Initiated` incidents triggered by `handleCapturedPaymentForUnconfirmableOrder`.
4. Re-deliver failed webhooks from Razorpay/Stripe dashboard (safe due to idempotent `webhookEvents` deduplication).

### C. Database Outage / Corruption
1. Check MongoDB Atlas cluster status and connection pool saturation.
2. Verify read/write failover to primary replica.
3. If data corruption occurred, initiate MongoDB Atlas Point-in-Time Recovery (PITR) or restore latest verified archive tested by `scripts/backup-and-restore-test.sh`.

### D. Security Incident / Credential Compromise
1. Immediately rotate `JWT_SECRET`, `JWT_REFRESH_SECRET`, gateway secrets, and DB user password.
2. Force-revoke affected user sessions via `tokenVersion` bump and inspect `GET /api/v1/admin/audit-logs` for suspicious actor IPs and actions.
3. Preserve audit logs and notify affected users per DPDP/GDPR incident reporting timelines.

---

## 3. Blameless Postmortem Template (Required for SEV-1 / SEV-2)
- **Incident Summary & Impact:** Duration, affected orders/users, financial impact.
- **Timeline (UTC):** Detection → Triage → Mitigation → Resolution.
- **Root Cause (5 Whys):** Exact technical or process failure.
- **Action Items:** Concrete code/test/monitoring fixes with owner & due date.
