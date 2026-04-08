import type {
  TrackingEnvEntry,
  TrackingEnvGroups,
  TrackingEnvKey,
  TrackingPublicEnvKey,
  TrackingServerEnvKey,
} from "@/types/env";

export const DOPPLER_PROJECT_NAME = "locus-t-ai-backend" as const;

export const TRACKING_PUBLIC_ENV_KEYS = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_GTM_ID",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER",
] as const satisfies readonly TrackingPublicEnvKey[];

export const TRACKING_PRIVATE_ENV_KEYS = [
  "SITE_URL",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GOOGLE_SHEETS_ID",
  "GOOGLE_SERVICE_ACCOUNT_EMAIL",
  "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY",
  "RESEND_API_KEY",
  "RESEND_FROM_EMAIL_DEV",
  "RESEND_FROM_EMAIL_PROD",
  "RESEND_TO_EMAIL_DEV",
  "RESEND_TO_EMAIL_PROD",
] as const satisfies readonly TrackingServerEnvKey[];

export const TRACKING_ENV_KEYS = [
  ...TRACKING_PUBLIC_ENV_KEYS,
  ...TRACKING_PRIVATE_ENV_KEYS,
] as const satisfies readonly TrackingEnvKey[];

export const TRACKING_ENV_MANIFEST = [
  {
    key: "NEXT_PUBLIC_SITE_URL",
    visibility: "public",
    audience: "browser",
    required: true,
    purpose: "Public canonical site URL for client-side attribution and redirects.",
  },
  {
    key: "NEXT_PUBLIC_GTM_ID",
    visibility: "public",
    audience: "browser",
    required: true,
    purpose: "Google Tag Manager container ID for client-side tracking.",
  },
  {
    key: "NEXT_PUBLIC_SUPABASE_URL",
    visibility: "public",
    audience: "browser",
    required: true,
    purpose: "Supabase public URL for browser-safe reads and auth flows.",
  },
  {
    key: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    visibility: "public",
    audience: "browser",
    required: true,
    purpose: "Supabase browser-safe publishable key.",
  },
  {
    key: "NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER",
    visibility: "public",
    audience: "browser",
    required: true,
    purpose: "Phone number used to build WhatsApp prefilled message redirects.",
  },
  {
    key: "SITE_URL",
    visibility: "private",
    audience: "server",
    required: true,
    purpose: "Server-side canonical site URL used for backend coordination.",
  },
  {
    key: "SUPABASE_URL",
    visibility: "private",
    audience: "server",
    required: true,
    purpose: "Supabase server URL for service-role operations.",
  },
  {
    key: "SUPABASE_SERVICE_ROLE_KEY",
    visibility: "private",
    audience: "server",
    required: true,
    purpose: "Supabase service-role key for secure inserts and orchestration.",
  },
  {
    key: "GOOGLE_SHEETS_ID",
    visibility: "private",
    audience: "server",
    required: false,
    purpose: "Google Sheets document ID for backend sync jobs. Falls back to the repository default sheet when omitted.",
  },
  {
    key: "GOOGLE_SERVICE_ACCOUNT_EMAIL",
    visibility: "private",
    audience: "server",
    required: true,
    purpose: "Service account identity for Google Sheets API access.",
  },
  {
    key: "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY",
    visibility: "private",
    audience: "server",
    required: true,
    purpose: "Service account private key for Google Sheets API access.",
  },
  {
    key: "RESEND_API_KEY",
    visibility: "private",
    audience: "server",
    required: true,
    purpose: "Resend API key for transactional email delivery.",
  },
  {
    key: "RESEND_FROM_EMAIL_DEV",
    visibility: "private",
    audience: "server",
    required: true,
    purpose: "Development from-address for Resend payloads.",
  },
  {
    key: "RESEND_FROM_EMAIL_PROD",
    visibility: "private",
    audience: "server",
    required: true,
    purpose: "Production from-address for Resend payloads.",
  },
  {
    key: "RESEND_TO_EMAIL_DEV",
    visibility: "private",
    audience: "server",
    required: false,
    purpose: "Optional development recipient override. Defaults to the repository admin inbox.",
  },
  {
    key: "RESEND_TO_EMAIL_PROD",
    visibility: "private",
    audience: "server",
    required: false,
    purpose: "Optional production recipient override. Defaults to the repository admin inbox.",
  },
] as const satisfies readonly TrackingEnvEntry[];

export function getTrackingEnvVisibility(key: TrackingEnvKey): "public" | "private" {
  return key.startsWith("NEXT_PUBLIC_") ? "public" : "private";
}

export function splitTrackingEnvKeys(
  keys: readonly TrackingEnvKey[] = TRACKING_ENV_KEYS,
): TrackingEnvGroups {
  return {
    public: keys.filter(
      (key): key is TrackingPublicEnvKey => key.startsWith("NEXT_PUBLIC_"),
    ),
    private: keys.filter(
      (key): key is TrackingServerEnvKey => !key.startsWith("NEXT_PUBLIC_"),
    ),
  };
}
