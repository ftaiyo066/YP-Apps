# AGENTS.md

## Project Purpose

This repository is for a model agency management MVP used during in-game events.
The app manages models, customers, products, events, inventory, sales, and benefit delivery history.

The most important workflow is fast and accurate sales entry during events:

1. Record who bought what.
2. Keep the customer's favorite model separate from the staff/model who entered the sale.
3. Store item-level sale details.
4. Decrease inventory automatically while preserving inventory movement history.
5. Make sales and inventory data useful for future event stock planning.

## Tech Stack

- Frontend: Next.js App Router with TypeScript
- Hosting: Vercel
- Database: Supabase PostgreSQL
- Auth: custom login ID only, no password
- Session: httpOnly Cookie backed by a `sessions` table
- UI: Tailwind CSS and shadcn/ui

## MVP Scope

Implement these first:

- Login and session management
- User and role management
- Model, customer, product, benefit, event, and inventory management
- Customer favorite model management with multiple favorites
- Event participant models and event-specific product prices
- Sales entry with sale items
- Automatic inventory decrement on sale
- Manual benefit granting and pending/delivered tracking
- Sales reports by model, customer, product, event, month, and favorite model
- Remaining inventory and simple stock recommendation

Do not build these in the initial MVP unless explicitly requested:

- Compensation calculation
- Discord notifications
- AI prediction
- Complex calendar features
- File uploads
- Automatic benefit judgment
- Fine-grained audit log UI

## Critical Domain Rules

- Never store only sale totals. Always use `sales` plus `sale_items`.
- Never mix favorite model and seller/input user.
  - `sales.favorite_model_id`: who the customer supports.
  - `sales.seller_user_id`: who entered or handled the sale.
- Never overwrite inventory without history. Every inventory-changing operation must create an `inventory_movements` row.
- Always preserve sale-time unit prices in `sale_items.unit_price`.
- Product prices are layered:
  - `products.default_price`
  - `event_products.event_price`
  - `sale_items.unit_price`
- Customers can have multiple favorite models via `customer_favorite_models`.
- Login IDs are manually set by admins, normalized to lowercase, unique, 3-50 characters, and should allow only ASCII letters, numbers, hyphen, and underscore.

## Roles

Roles are:

- `admin`
- `manager`
- `staff`
- `model`

General rules:

- Only `admin` can manage users and delete records.
- `admin` and `manager` can manage models, products, benefits, events, and inventory.
- All roles can register/edit customers, enter sales, grant benefits, and view reports.
- Important operations must record the acting user ID.

## Sales And Inventory Transaction

Sales creation must be atomic. A partial sale must never remain if any step fails.

A successful sale should:

1. Insert `sales`.
2. Insert `sale_items`.
3. Increase `event_inventories.sold_quantity`.
4. Decrease `event_inventories.remaining_quantity`.
5. Insert `inventory_movements` rows with `movement_type = 'sale'`.
6. Insert `customer_benefit_histories` rows if benefits were selected.

Inventory shortage behavior:

- `staff` and `model`: cannot register sales that exceed inventory.
- `admin` and `manager`: can force-register only after an explicit warning confirmation.

## UI Priorities

Keep admin screens simple. Prioritize correctness and readability over visual polish.

The sales entry screen is the exception and must be optimized for mobile event use:

- Event selection can be fixed for repeated entries.
- Customers are searchable.
- New customers can be quickly registered inline.
- Favorite model candidates should prefer the selected customer's favorites.
- Only event products should be shown.
- Event price should be applied automatically.
- Quantity changes should update subtotals and totals immediately.
- After submit, return to the same event's sales entry flow.

## Implementation Style

- Prefer type-safe server-side code and clear validation boundaries.
- Keep database access and business transactions out of React components.
- Use focused server actions or server use-case functions for mutations.
- Use Supabase SQL migrations for schema, constraints, indexes, views, and transactional RPC where needed.
- Keep comments rare and useful; explain domain invariants or non-obvious transaction logic.
- Avoid unrelated refactors while implementing MVP features.
