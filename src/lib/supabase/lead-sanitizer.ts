import type {
  LeadSubmissionInput,
  LeadValidationResult,
  LeadValidationSuccess,
} from "@/types/lead";
import type { TrackingPageHistoryEntry } from "@/types/tracking";

const MAX_TEXT_LENGTH = 5000;
const MAX_SHORT_TEXT_LENGTH = 500;
const MAX_HISTORY_ENTRIES = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function trimToLength(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function normalizeNullableText(value: unknown, maxLength = MAX_SHORT_TEXT_LENGTH): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = trimToLength(value, maxLength);
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeRequiredText(value: unknown, fieldName: string, maxLength = MAX_SHORT_TEXT_LENGTH): string {
  if (typeof value !== "string") {
    throw new Error(`${fieldName} is required`);
  }

  const trimmed = trimToLength(value, maxLength);
  if (!trimmed) {
    throw new Error(`${fieldName} is required`);
  }

  return trimmed;
}

function normalizeEmail(value: unknown): string {
  const email = normalizeRequiredText(value, "email", MAX_SHORT_TEXT_LENGTH).toLowerCase();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    throw new Error("email is invalid");
  }

  return email;
}

function normalizePhone(value: unknown): string {
  const raw = normalizeRequiredText(value, "phone", MAX_SHORT_TEXT_LENGTH);
  const phone = raw.replace(/[^\d+()\-\s.]/g, "");
  if (!/\d{6,}/.test(phone)) {
    throw new Error("phone is invalid");
  }

  return phone;
}

function normalizeStringArray(value: unknown, fieldName: string): readonly string[] {
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => trimToLength(item, MAX_SHORT_TEXT_LENGTH))
      .filter(Boolean)
      .slice(0, MAX_HISTORY_ENTRIES);
  }

  if (!Array.isArray(value)) {
    return [];
  }

  const items = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => trimToLength(item, MAX_SHORT_TEXT_LENGTH))
    .filter(Boolean);

  if (items.length > MAX_HISTORY_ENTRIES) {
    throw new Error(`${fieldName} exceeds the maximum allowed items`);
  }

  return items;
}

function normalizePageHistory(value: unknown): readonly TrackingPageHistoryEntry[] {
  if (typeof value === "string") {
    try {
      return normalizePageHistory(JSON.parse(value));
    } catch {
      return [];
    }
  }

  if (!Array.isArray(value)) {
    return [];
  }

  const history: TrackingPageHistoryEntry[] = [];

  for (const item of value.slice(0, MAX_HISTORY_ENTRIES)) {
    if (!isRecord(item)) {
      continue;
    }

    const pageUrl = normalizeNullableText(item.page_url, MAX_TEXT_LENGTH);
    const pagePath = normalizeNullableText(item.page_path, MAX_SHORT_TEXT_LENGTH);
    const recordedAt = normalizeNullableText(item.recorded_at, MAX_SHORT_TEXT_LENGTH);

    if (!pageUrl || !pagePath || !recordedAt) {
      continue;
    }

    history.push({
      page_url: pageUrl,
      page_path: pagePath,
      recorded_at: recordedAt,
    });
  }

  return history;
}

function normalizePageUrl(value: unknown, fieldName: string): string {
  const pageUrl = normalizeRequiredText(value, fieldName, MAX_TEXT_LENGTH);
  const parsed = new URL(pageUrl);

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error(`${fieldName} must be an http or https URL`);
  }

  return parsed.toString();
}

function normalizePagePath(value: unknown, fieldName: string): string {
  const pagePath = normalizeRequiredText(value, fieldName, MAX_SHORT_TEXT_LENGTH);
  if (!pagePath.startsWith("/")) {
    throw new Error(`${fieldName} must start with /`);
  }

  return pagePath;
}

function normalizeOptionalTrackingValue(value: unknown): string | null {
  return normalizeNullableText(value, MAX_SHORT_TEXT_LENGTH);
}

function normalizeLeadPayload(raw: unknown): LeadSubmissionInput {
  if (!isRecord(raw)) {
    throw new Error("Request body must be a JSON object");
  }

  return {
    name: normalizeRequiredText(raw.name, "name"),
    phone: normalizePhone(raw.phone),
    email: normalizeEmail(raw.email),
    message: normalizeRequiredText(raw.message, "message", MAX_TEXT_LENGTH),
    form_name: normalizeRequiredText(raw.form_name, "form_name"),
    enquiry_category: normalizeRequiredText(raw.enquiry_category, "enquiry_category"),
    selected_service: normalizeRequiredText(raw.selected_service, "selected_service"),
    selected_product_ids: normalizeStringArray(raw.selected_product_ids, "selected_product_ids"),
    selected_product_names: normalizeStringArray(raw.selected_product_names, "selected_product_names"),
    utm_source: normalizeOptionalTrackingValue(raw.utm_source),
    utm_medium: normalizeOptionalTrackingValue(raw.utm_medium),
    utm_campaign: normalizeOptionalTrackingValue(raw.utm_campaign),
    utm_content: normalizeOptionalTrackingValue(raw.utm_content),
    utm_term: normalizeOptionalTrackingValue(raw.utm_term),
    gclid: normalizeOptionalTrackingValue(raw.gclid),
    fbclid: normalizeOptionalTrackingValue(raw.fbclid),
    msclkid: normalizeOptionalTrackingValue(raw.msclkid),
    ttclid: normalizeOptionalTrackingValue(raw.ttclid),
    click_id: normalizeOptionalTrackingValue(raw.click_id),
    tracking_session_id: normalizeRequiredText(raw.tracking_session_id, "tracking_session_id", MAX_SHORT_TEXT_LENGTH),
    landing_page_url: normalizeNullableText(raw.landing_page_url, MAX_TEXT_LENGTH),
    landing_page_path: normalizeNullableText(raw.landing_page_path, MAX_SHORT_TEXT_LENGTH),
    page_url: normalizePageUrl(raw.page_url, "page_url"),
    page_path: normalizePagePath(raw.page_path, "page_path"),
    page_history: normalizePageHistory(raw.page_history),
    referrer: normalizeNullableText(raw.referrer, MAX_TEXT_LENGTH),
    user_agent: normalizeNullableText(raw.user_agent, MAX_TEXT_LENGTH),
  };
}

export function validateLeadSubmission(raw: unknown): LeadValidationResult {
  try {
    const value = normalizeLeadPayload(raw);

    return {
      ok: true,
      value: {
        ...value,
        sheet_synced: false,
        email_sent: false,
        whatsapp_redirected: false,
      },
      warnings: [],
    } satisfies LeadValidationSuccess;
  } catch (error) {
    return {
      ok: false,
      errors: [error instanceof Error ? error.message : "Invalid lead submission payload"],
    };
  }
}
