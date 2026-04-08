export type EnvVisibility = "public" | "private";

export type TrackingPublicEnvKey =
  | "NEXT_PUBLIC_SITE_URL"
  | "NEXT_PUBLIC_GTM_ID"
  | "NEXT_PUBLIC_SUPABASE_URL"
  | "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
  | "NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER";

export type TrackingServerEnvKey =
  | "SITE_URL"
  | "SUPABASE_URL"
  | "SUPABASE_SERVICE_ROLE_KEY"
  | "GOOGLE_SHEETS_ID"
  | "GOOGLE_SERVICE_ACCOUNT_EMAIL"
  | "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY"
  | "RESEND_API_KEY"
  | "RESEND_FROM_EMAIL_DEV"
  | "RESEND_FROM_EMAIL_PROD"
  | "RESEND_TO_EMAIL_DEV"
  | "RESEND_TO_EMAIL_PROD";

export type TrackingEnvKey = TrackingPublicEnvKey | TrackingServerEnvKey;

export interface TrackingEnvEntry {
  readonly key: TrackingEnvKey;
  readonly visibility: EnvVisibility;
  readonly audience: "browser" | "server";
  readonly required: boolean;
  readonly purpose: string;
}

export interface TrackingEnvGroups {
  readonly public: readonly TrackingPublicEnvKey[];
  readonly private: readonly TrackingServerEnvKey[];
}

export interface TrackingEnvContract {
  readonly public: Readonly<Record<TrackingPublicEnvKey, string>>;
  readonly private: Readonly<Record<TrackingServerEnvKey, string>>;
}
