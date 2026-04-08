<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes - APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project structure rule

- `scripts/` is only for setup, bootstrap, verification, and helper scripts.
- `src/lib/tracking/` owns attribution capture, GTM, GA4, cookies, session storage, tracking helpers, and Phase 2/Phase 3 env setup.
- `src/lib/backend/` owns backend orchestration and workflow coordination.
- `src/lib/supabase/` owns Supabase server access, inserts, schema mapping, auto-create table flow, and DB helpers.
- `src/lib/sheets/` owns Google Sheets API integration only, including tab creation, header creation, and secondary sync helpers.
- `src/lib/email/` owns email provider integration, fixed email formatting, and payload builders.
- `src/lib/whatsapp/` owns WhatsApp prefilled message generation and redirect helpers.
- `src/lib/utils/` owns shared pure utilities only.
- `src/types/` owns shared TypeScript types, interfaces, payload contracts, result contracts, and schema-safe shapes.

# Phase ownership

- Phase 2 and Phase 3 work belongs in `src/lib/tracking/`.
- Phase 4 work belongs in `src/lib/supabase/`.
- Phase 5 work belongs in `src/lib/sheets/`.
- Phase 6 work belongs in `src/lib/email/`.
- Phase 7 work belongs in `src/lib/whatsapp/`.

# Env rules

- Always use Doppler project `locus-t-ai-backend`.
- Always use existing Supabase secrets from Doppler.
- Keep server-only secrets out of client code and only prefix browser-safe values with `NEXT_PUBLIC_`.
- Document required env vars only; do not invent extras.
- Keep local development and deployment compatible with Doppler-managed secrets.
- Connect Supabase using official Supabase server-side access only.
- Connect Google Sheets using the Google Sheets API only; do not use Google Apps Script.
- Any required Supabase table and Google Sheets tab setup should be created automatically by code when supported by the project flow.

# Tracking defaults

- Treat GTM Account ID `6346744109` and GA4 Account ID `389036374` as the fixed defaults for every new project.
- Treat `<PROJECT_NAME>` as the project name placeholder in this repository.
- Every new project must create its own GTM container automatically inside GTM Account ID `6346744109` using `<PROJECT_NAME>` as the container name.
- Every new project must create its own GA4 property automatically inside GA4 Account ID `389036374` using `<PROJECT_NAME>` as the property name.
- GTM and GA4 success tracking must only fire after confirmed backend success.

# Supabase defaults

- Use Supabase credentials from Doppler only.
- Treat `public."leads_<PROJECT_SLUG>"` as the system-of-record table pattern for this repository.
- Keep Supabase insert logic server-side only and return deterministic JSON from the API route.
- Auto-create the required Supabase table when the setup flow supports it, while keeping naming consistent with the repository pattern.
- Do not expose the service role key to the client under any circumstances.

# Sheets defaults

- Use Google Sheets API only.
- Treat spreadsheet ID `13ihBhitA3yUc5I_IC9Bi58AxLaY88LRLOjnxH6AAQJQ` as the active secondary sync target.
- Treat `leads_<PROJECT_SLUG>` as the tab naming pattern for this repository.
- Auto-create the target Google Sheets tab and required headers when missing.
- Sheets sync must never block lead creation and must only run after confirmed Supabase success.

# Email defaults

- All admin notification emails must be sent to `ava@locus-t.com.my`.
- All admin notification emails must use the fixed sender branding `Alphaonlineclass`.
- Email formatting must be fixed, professional, and generated automatically by the system.
- Email sending must not block confirmed lead creation.