# Architecture

```mermaid
flowchart LR
  Customer[Next.js web] --> API[NestJS API v1]
  API --> DB[(PostgreSQL + pgvector)]
  API --> Cache[(Redis / BullMQ)]
  API --> AI[FastAPI AI service]
  API --> Payments[Razorpay / Stripe adapters]
  API <--> Realtime[Socket.IO gateway]
```

The web application owns presentation and optimistic UI only. Price calculation, stock checks, coupons, order transitions, payment webhooks, and permissions belong in NestJS. In the demo, `app/api/orders` mirrors a minimal API contract so checkout works without services running.

Order state transitions are allow-listed: pending payment → payment confirmed → restaurant accepted → preparing → ready for pickup → assigned → out for delivery → delivered. Cancellations and refunds are audit events, never client-defined statuses.

## Differentiating service flows

```mermaid
sequenceDiagram
  participant C as Customer
  participant W as Web app
  participant O as Order service
  participant R as Realtime gateway
  participant D as Delivery service
  C->>W: Place order
  W->>O: Validated, idempotent order request
  O-->>R: Authoritative status event
  R-->>W: User-scoped tracking update
  D-->>R: Active assignment/location update
  R-->>W: ETA and authorized route state
```

The local UI calls a stage-based tracking endpoint every time its demo state progresses. Production substitutes a Socket.IO room keyed to the authenticated order; delivery location is emitted only while a partner is assigned to an active delivery.

```mermaid
flowchart LR
  P[User preferences and order history] --> H[Hybrid ranker]
  C[Context: time, budget, availability] --> H
  H --> X[Explainable recommendations]
  Q[Support question] --> E[Embedding + policy retrieval]
  E --> G[Guarded answer composer]
  G --> Z[Citations to approved policies]
```

The demo recommendation endpoint is a transparent, rule-based cold-start fallback. The support endpoint retrieves only approved public policy snippets and explicitly refuses access to private payment or order data. The FastAPI service is the boundary for production embeddings, vector retrieval, model versioning, and evaluation.
