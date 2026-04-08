import type { TrackingAttributionParamKey } from "@/types/tracking";
import { PROJECT_NAME_PLACEHOLDER } from "@/lib/utils/project-template";

export const TRACKING_PROJECT_NAME = PROJECT_NAME_PLACEHOLDER;
export const DEFAULT_GTM_ACCOUNT_ID = "6346744109" as const;
export const DEFAULT_GA4_ACCOUNT_ID = "389036374" as const;

export const TRACKING_STORAGE_KEY = "tracking_state" as const;
export const TRACKING_SESSION_ID_KEY = "tracking_session_id" as const;
export const TRACKING_SUCCESS_EVENT_PREFIX = "tracking_success_event:" as const;
export const TRACKING_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
export const TRACKING_MAX_PAGE_HISTORY = 20;

export const TRACKING_ATTRIBUTION_PARAM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "fbclid",
  "msclkid",
  "ttclid",
  "click_id",
] as const satisfies readonly TrackingAttributionParamKey[];

export const TRACKING_GTM_SRC = "https://www.googletagmanager.com/gtm.js" as const;
export const TRACKING_GTM_NOSCRIPT_SRC = "https://www.googletagmanager.com/ns.html" as const;
