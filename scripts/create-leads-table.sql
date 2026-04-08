create extension if not exists pgcrypto;

create table if not exists public."leads_<PROJECT_SLUG>" (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  phone text not null,
  email text not null,
  message text not null,
  form_name text not null,
  enquiry_category text not null,
  selected_service text not null,
  selected_product_ids text[] not null default '{}'::text[],
  selected_product_names text[] not null default '{}'::text[],
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  gclid text,
  fbclid text,
  msclkid text,
  ttclid text,
  click_id text,
  tracking_session_id text not null,
  landing_page_url text,
  landing_page_path text,
  page_url text not null,
  page_path text not null,
  page_history jsonb not null default '[]'::jsonb,
  referrer text,
  user_agent text,
  sheet_synced boolean not null default false,
  email_sent boolean not null default false,
  whatsapp_redirected boolean not null default false
);

create index if not exists "leads_<PROJECT_SLUG>_created_at_idx"
  on public."leads_<PROJECT_SLUG>" (created_at desc);

create index if not exists "leads_<PROJECT_SLUG>_email_idx"
  on public."leads_<PROJECT_SLUG>" (email);

create index if not exists "leads_<PROJECT_SLUG>_tracking_session_id_idx"
  on public."leads_<PROJECT_SLUG>" (tracking_session_id);
