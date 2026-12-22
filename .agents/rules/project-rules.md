---
trigger: always_on
---

PROJECT: ModGrid (modgrid.in), an Indian online store for car accessories and modifications.
Tagline: "Every mod, mapped to your car."
Launch corridor: Udupi-Manipal-Mangalore (Coastal Karnataka, NH-66, KA-20 / KA-19).
Hero starter trio: Maruti Suzuki Swift (4th Gen 2024+), Hyundai Creta (2nd Gen Facelift 2024+), Mahindra Thar (3-Door 2020+). Full fitment database targets 40 Indian-market vehicles.
Differentiators: verified fitment, bundled installation, road-legal curation, real installed photos, AI preview.

STACK:
- Next.js 16 (App Router) + TypeScript (strict) + Tailwind CSS v4 + shadcn/ui (Radix)
- Supabase: Postgres, Auth, Storage, Row Level Security on every table
- Razorpay for prepaid payments (TEST MODE only until told otherwise)
- Zod for all input validation; Playwright for end-to-end tests; Vitest for unit tests
- Deploy target: Vercel (bom1 Mumbai)

CONVENTIONS:
- Mobile-first (most Indian traffic is on phones over 4G). Target LCP under 2.5s.
- INR currency stored as integer paise, prices GST-inclusive, each product has an HSN code and GST rate field (services use SAC 998729).
- Never hardcode secrets. Use .env.local and keep .env.example up to date.
- Every API route validates input (Zod), checks authorization and rate-limits.
- Small, focused commits with clear messages. Add or update tests with each feature.
- Accessible by default (labels, keyboard, WCAG AA contrast, icon + text status badges).
- Copy must be original. Do NOT copy text, images or layouts from other stores.

LEGAL GUARDRAILS (hard rules):
- Never list: sirens, police-style or red/blue flashers and strobes, flame-kit exhausts, loud or multi-tone horns, fake government, police, army or press stickers/plates, aftermarket window sunfilms/tints, metal bull bars/crash guards.
- Every product has a legal_status: "road_legal" | "needs_rto_approval" | "off_road_only".
- Never claim a product is legal unless the admin set and verified that status.
- Uploaded customer photos need explicit consent and a deletion option.

WORKFLOW:
- Implement one phase at a time; run Section D verification after each phase.
- After each feature: run tests, then verify in the browser with screenshots (desktop + mobile).
- State assumptions clearly instead of guessing silently.
