# Data model (ERD)

BMAD agent: Architect

All tables use a UUID v7 primary key `id` and `created_at` and `updated_at` timestamps (`timestamptz`, UTC). Money is stored as whole poisha in `bigint` columns (1 taka = 100 poisha).

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : holds
    USERS ||--o{ DEALS : "owns as salesperson"
    USERS ||--o{ CUSTOMERS : creates
    USERS ||--o{ QUOTATIONS : approves
    USERS ||--o{ AUDIT_EVENTS : "acts in"
    CUSTOMERS ||--o{ DEALS : "is offered"
    DEALS ||--o{ QUOTATIONS : "has versions"
    DEALS |o--o| QUOTATIONS : "won by"
    QUOTATIONS ||--o{ QUOTATION_LINES : lists
    QUOTATIONS |o--o{ QUOTATIONS : "revised from"
    PRODUCTS ||--o{ QUOTATION_LINES : "priced in"
    DEALS ||--o{ AUDIT_EVENTS : "has history"

    USERS {
        uuid id PK
        text email UK
        text password_hash
        text full_name
        text role "salesperson, sales_director"
        boolean is_active
    }
    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        uuid family_id
        text token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
    }
    CUSTOMERS {
        uuid id PK
        text name
        text name_bn
        text phone
        text email
        uuid created_by FK
    }
    PRODUCTS {
        uuid id PK
        text sku UK
        text name
        text name_bn
        bigint unit_price_poisha "greater than 0"
        boolean is_active
    }
    DEALS {
        uuid id PK
        uuid customer_id FK
        uuid salesperson_id FK
        text title
        bigint expected_amount_poisha "greater than 0"
        text stage "new, qualified, proposal, won, lost"
        text lost_reason
        timestamptz lost_at
        uuid won_quotation_id FK
        bigint won_amount_poisha
        timestamptz won_at
    }
    QUOTATIONS {
        uuid id PK
        uuid deal_id FK
        int version "unique with deal_id"
        text status "draft, pending_approval, approved, sent, accepted, rejected, expired, cancelled"
        bigint total_poisha
        boolean needs_approval
        uuid approved_by FK
        timestamptz approved_at
        text return_note
        timestamptz sent_at
        date valid_until
        timestamptz accepted_at
        timestamptz rejected_at
        text rejection_reason
        timestamptz cancelled_at
        uuid revised_from_id FK
    }
    QUOTATION_LINES {
        uuid id PK
        uuid quotation_id FK
        int position
        uuid product_id FK
        text product_name "snapshot"
        bigint unit_price_poisha "snapshot"
        int quantity "at least 1"
        bigint line_total_poisha
    }
    AUDIT_EVENTS {
        uuid id PK
        text entity_type "deal, quotation, customer, product"
        uuid entity_id
        uuid deal_id FK
        text action
        jsonb before
        jsonb after
        uuid actor_id FK "null for system"
        timestamptz occurred_at
    }
```

Text alternative: a user holds refresh tokens, owns deals as salesperson, creates customers, approves quotations and acts in audit events. A customer is offered many deals. A deal has many quotation versions and may be won by one of them. A quotation lists many lines and may be revised from an earlier quotation. A product is priced in many quotation lines. A deal has many audit events.

## Keys, constraints and indexes

| Table | Constraint or index | Purpose |
|---|---|---|
| users | `uq_users_email` | One account per email |
| products | `uq_products_sku`; CHECK `unit_price_poisha > 0` | Unique SKU; no free or negative price |
| deals | `idx_deals_salesperson_id_stage`, `idx_deals_customer_id`; CHECK `expected_amount_poisha > 0`; CHECK stage in the five values | Fast owner, stage and customer lists |
| quotations | `uq_quotations_deal_id_version`; `idx_quotations_status_valid_until`; CHECK status in the eight values | Unique version per deal; fast expiry sweep |
| quotation_lines | CHECK `quantity >= 1`; CHECK `line_total_poisha = unit_price_poisha * quantity` | Rule 02 enforced by the database as well as the code |
| audit_events | `idx_audit_events_deal_id_occurred_at`; trigger refusing UPDATE and DELETE | Fast history view; history cannot be changed |
| refresh_tokens | `uq_refresh_tokens_token_hash` | Look-up by hashed token |

Text columns hold UTF-8, NFC-normalised. Customer and product search uses `ILIKE` over the English and Bangla name columns.
