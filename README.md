# ModGrid — Phase 1 Core Store

**Tagline:** *Every mod, mapped to your car.*  
**Launch Corridor:** Udupi · Manipal · Mangalore (Coastal Karnataka, NH-66, KA-20 / KA-19)

Phase 1 delivers the core e-commerce storefront, dark automotive design system, Supabase Postgres schema + RLS migrations, idempotent 30-product seed data, search & filters, cart, guest checkout (Razorpay Test Mode + COD OTP stub), protected order tracking, downloadable GST Tax Invoice PDFs, policy pages, and an admin console with safe image upload & road-legal publish guardrails.

## Quick Start (Local Demo Mode)

```bash
cp .env.example .env.local
# Edit .env.local to set DEMO_ADMIN_PASSWORD and random cookie secrets
npm install
npm run dev
```

Visit `http://localhost:3000`. Admin console: `http://localhost:3000/admin/login`.

## Quality Checks

```bash
npm run lint
npm run typecheck
npm run test          # Vitest unit tests
npm run build
npm run test:e2e      # Playwright (mobile 390x844 + desktop 1440x900)
```

## Connecting Real Supabase (Postgres + Auth + Storage + RLS)

1. Create a Supabase project (or start local Docker via `npx supabase start`).
2. Run [`supabase/migrations/0001_phase1_core_store.sql`](supabase/migrations/0001_phase1_core_store.sql) followed by [`supabase/seed.sql`](supabase/seed.sql) *(regenerate anytime via `npx tsx src/scripts/generate-seed-sql.ts`)*.
3. Populate `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.
4. Create an admin Auth user in Supabase and set `profiles.role = 'admin'`.
5. Note: `src/lib/db/index.ts` reads catalog/orders from Supabase when configured; write RPC migrations for checkout/webhooks are scheduled before enabling live Supabase production traffic.

## Stubbed / Mocked Items (Must Replace Before Live Launch)

- **Supabase Persistence:** Local JSON-file demo store (`.local-data/store.json`) runs only when Supabase env vars are unset (hard-blocked when `VERCEL_ENV=production`).
- **Payments (Razorpay):** Mock Test Mode confirmation dialog when placeholder keys are present; live/test Razorpay Checkout popup + webhook settlement require real merchant keys.
- **Courier / Pincode API:** `StubCourierProvider` backed by 23 seeded Coastal Karnataka & metro pincodes (replace with Shiprocket/Delhivery).
- **WhatsApp / Email / COD OTP:** Console/stub dispatcher (`ALLOW_TEST_OTP_IN_DEV=true` uses deterministic `424242` in dev only — set `false` in production).
- **Rate Limiter:** Process-local LRU in dev; set `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` on Vercel production.
- **Imagery & GST Details:** Cohesive AI-generated dark studio placeholder WebPs (replace with real installed car photos in Phase 5); placeholder `GSTIN 29AABCM0000A1Z5` & seller address require CA review.
