# API contract

All production endpoints are versioned under `/v1`, return `{ "data": ... }`, and require a bearer token except public discovery endpoints.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/v1/auth/login` | Starts an authenticated session |
| `GET` | `/v1/restaurants` | Paginated discovery with filters |
| `POST` | `/v1/cart/items` | Adds a server-validated cart item |
| `POST` | `/v1/orders` | Creates an idempotent order |
| `POST` | `/v1/payments/razorpay/webhook` | Verifies provider event signatures |
| `GET` | `/v1/orders/:id/tracking` | Returns authorized tracking data |
| `GET` | `/api/recommendations` | Demo hybrid-style recommendations with reasons |
| `POST` | `/api/support` | Demo policy retrieval with source citations |
| `GET` | `/api/orders/:id/tracking` | Demo status lifecycle and ETA updates |

Example order request:

```json
{"items":[{"menuItemId":"mi_1","quantity":1}],"address":"14 Lake View Road","paymentMethod":"Cash on delivery","idempotencyKey":"uuid"}
```

The demo’s `POST /api/orders` accepts `items`, `address`, and `paymentMethod` and returns a simulated ID. It does not charge a payment method.

`/api/recommendations?q=vegetarian&budget=400` is an explainable cold-start fallback, not a trained personalized model. `/api/support` accepts `{ "question": "Can I cancel an order?" }` and returns a grounded answer plus approved policy citations. Neither endpoint accesses private order, payment, or identity records.
