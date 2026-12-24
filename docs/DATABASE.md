# Database design

All money is stored in integer minor units. Foreign keys, a unique order idempotency key, availability indexes, and status history are included in `prisma/schema.prisma`.

```mermaid
erDiagram
 USER ||--o{ ADDRESS : owns
 USER ||--o{ ORDER : places
 USER ||--o{ SESSION : has
 RESTAURANT ||--o{ MENU_ITEM : lists
 RESTAURANT ||--o{ ORDER : fulfils
 ORDER ||--|{ ORDER_ITEM : contains
 ORDER ||--o{ ORDER_STATUS_HISTORY : records
 ORDER ||--o| PAYMENT : settles
```

Inventory reservation, order creation, payment reconciliation, and refunds must run in database transactions in the production API.
