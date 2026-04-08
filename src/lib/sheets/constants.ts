import type { GoogleSheetsTabName } from "@/types/sheets";
import { LEADS_RESOURCE_NAME } from "@/lib/utils/project-template";

export function getGoogleSheetsSpreadsheetId(): string {
  return (
    process.env.GOOGLE_SHEETS_ID?.trim() ??
    "13ihBhitA3yUc5I_IC9Bi58AxLaY88LRLOjnxH6AAQJQ"
  );
}

export const GOOGLE_SHEETS_TAB_NAME = LEADS_RESOURCE_NAME satisfies GoogleSheetsTabName;

export const GOOGLE_SHEETS_HEADERS = [
  "id",
  "created_at",
  "name",
  "phone",
  "email",
  "message",
  "form_name",
  "enquiry_category",
  "selected_service",
  "selected_product_ids",
  "selected_product_names",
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
  "tracking_session_id",
  "landing_page_url",
  "landing_page_path",
  "page_url",
  "page_path",
  "page_history",
  "referrer",
  "user_agent",
  "sheet_synced",
  "email_sent",
  "whatsapp_redirected",
] as const;

export const GOOGLE_SHEETS_API_BASE = "https://sheets.googleapis.com/v4" as const;
