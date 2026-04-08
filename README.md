# Next.js Lead Capture Template

Reusable Next.js 16 App Router template for lead capture flows that:

- writes the primary record to Supabase
- syncs the lead to a fixed Google Sheets spreadsheet tab named `leads_<PROJECT_SLUG>`
- sends a formatted admin email
- returns a prefilled WhatsApp redirect
- fires GTM / GA4 success tracking only after confirmed backend success

## Template placeholders

Before using this template, replace these placeholders anywhere they appear:

- `<PROJECT_NAME>`
- `<PROJECT_SLUG>`
- `leads_<PROJECT_SLUG>`

## Required setup

1. Copy `.env.example` to `.env.local` or use Doppler with project `locus-t-ai-backend`.
2. Replace placeholder values with project-specific values.
3. Keep server-only secrets private. Only browser-safe values should use the `NEXT_PUBLIC_` prefix.
4. Apply the Supabase table helper and ensure the Google Sheets tab exists before production launch.

## Important defaults

- GTM account ID: `6346744109`
- GA4 account ID: `389036374`
- Secondary Google Sheets spreadsheet ID: `13ihBhitA3yUc5I_IC9Bi58AxLaY88LRLOjnxH6AAQJQ`
- Admin notification recipient: `ava@locus-t.com.my`
- Email sender branding: `Alphaonlineclass`

## Backend structure

- `src/lib/tracking/`: attribution capture, GTM / GA4 helpers, env manifest, success tracking
- `src/lib/backend/`: workflow orchestration for lead submission
- `src/lib/supabase/`: Supabase config, inserts, status updates, schema-safe lead handling
- `src/lib/sheets/`: Google Sheets auth, constants, and non-blocking sync
- `src/lib/email/`: admin email config, template, and delivery
- `src/lib/whatsapp/`: prefilled message and redirect generation
- `src/types/`: shared contracts for the workflow

## Scripts

- `pnpm provision:analytics`: create or reuse the GTM container and GA4 property for `<PROJECT_NAME>`
- `pnpm supabase:apply-leads`: apply the placeholder Supabase table SQL
- `pnpm sheets:ensure-leads`: create the `leads_<PROJECT_SLUG>` tab and headers if missing
- `pnpm sheets:seed:test`: seed sample rows into the configured sheet for smoke testing
- `pnpm lint`
- `pnpm typecheck`
- `pnpm build`

## Notes

- Supabase is the system of record. Secondary services must not block successful lead creation.
- The default page is a smoke-test form for the end-to-end lead workflow, not a production landing page.
- Generated temp artifacts and local env files should not be committed.
