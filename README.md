# Digital Heroes — Web-to-Print & Production Management Platform

A full-stack Web-to-Print (W2P) e-commerce, constrained artwork studio, versioned proofing, and press-floor production management platform built for commercial printing operations across 6 product divisions.

## System Architecture

- **Frontend (`client/`):** React 19, Vite, Tailwind CSS, React-Konva (constrained millimeter canvas), Lucide Icons. Deployed on Vercel.
- **Backend (`server/`):** Node.js, Express, PDFKit (300 DPI bleed-ready PDF generator), Archiver (standardized ZIP output), CSV-Parse (variable data merge). Deployed on Render.
- **Database, Auth & Storage:** Supabase (PostgreSQL with Row-Level Security, JWT Role-Based Auth for `customer` and `admin`, and Storage Buckets).

## Database Schema (PostgreSQL / Supabase)

1. **`profiles`** — `id` (UUID, PK), `full_name` (TEXT), `email` (TEXT), `role` (`'customer' | 'admin'`), `created_at` (TIMESTAMPTZ)
2. **`products`** — `id` (UUID, PK), `slug` (TEXT, UNIQUE), `division`, `division_label`, `name`, `tagline`, `description`, `base_setup_fee`, `rate_per_sq_cm`, `min_width_mm`, `max_width_mm`, `default_width_mm`, `min_height_mm`, `max_height_mm`, `default_height_mm`, `bleed_mm`, `safe_margin_mm`, `supports_csv`, `materials` (JSONB), `discount_tiers` (JSONB), `print_area_rules` (JSONB), `active` (BOOLEAN)
3. **`saved_designs`** — `id` (UUID, PK), `user_id` (UUID, FK), `product_id` (UUID, FK), `title`, `config` (JSONB), `canvas_state` (JSONB), `preview_data_url`, `created_at`
4. **`orders`** — `id` (UUID, PK), `order_number` (TEXT, UNIQUE), `user_id` (UUID, FK), `product_id` (UUID, FK), `stage` (`QUOTE | ORDER | ARTWORK | PROOF | PRODUCTION | COMPLETED`), `payment_status` (`UNPAID | PAID`), `config` (JSONB), `canvas_state` (JSONB), `csv_rows` (JSONB), `subtotal`, `vat_amount`, `total_amount`, `proof_approved` (BOOLEAN), `output_zip_url`, `xero_payload` (JSONB), `created_at`
5. **`order_proofs`** — `id` (UUID, PK), `order_id` (UUID, FK), `version` (INT), `status` (`PENDING | APPROVED | CHANGES_REQUESTED`), `preview_data_url`, `notes`, `created_at`

## Local Setup

### Backend (`server/`)
~~~bash
cd server && npm install
# Configure server/.env with PORT=5001, CLIENT_URL, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, VAT_RATE=0.20
node src/index.js
~~~

### Frontend (`client/`)
~~~bash
cd client && npm install
# Configure client/.env with VITE_API_URL=http://localhost:5001/api, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm run dev
~~~
