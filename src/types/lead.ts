import type { TrackingPageHistoryEntry } from "@/types/tracking";

export type LeadDatabaseTableName = `leads_${string}`;

export interface LeadSubmissionInput {
  readonly name: string;
  readonly phone: string;
  readonly email: string;
  readonly message: string;
  readonly form_name: string;
  readonly enquiry_category: string;
  readonly selected_service: string;
  readonly selected_product_ids: readonly string[];
  readonly selected_product_names: readonly string[];
  readonly utm_source: string | null;
  readonly utm_medium: string | null;
  readonly utm_campaign: string | null;
  readonly utm_content: string | null;
  readonly utm_term: string | null;
  readonly gclid: string | null;
  readonly fbclid: string | null;
  readonly msclkid: string | null;
  readonly ttclid: string | null;
  readonly click_id: string | null;
  readonly tracking_session_id: string;
  readonly landing_page_url: string | null;
  readonly landing_page_path: string | null;
  readonly page_url: string;
  readonly page_path: string;
  readonly page_history: readonly TrackingPageHistoryEntry[];
  readonly referrer: string | null;
  readonly user_agent: string | null;
}

export interface LeadDatabaseRow extends LeadSubmissionInput {
  readonly id: string;
  readonly created_at: string;
  readonly sheet_synced: boolean;
  readonly email_sent: boolean;
  readonly whatsapp_redirected: boolean;
}

export type LeadInsertRow = Omit<LeadDatabaseRow, "id" | "created_at">;

export interface LeadValidationSuccess {
  readonly ok: true;
  readonly value: LeadInsertRow;
  readonly warnings: readonly string[];
}

export interface LeadValidationFailure {
  readonly ok: false;
  readonly errors: readonly string[];
}

export type LeadValidationResult = LeadValidationSuccess | LeadValidationFailure;

export interface LeadSubmissionResponse {
  readonly leadSaved: boolean;
  readonly leadId: string | null;
  readonly sheetSynced: boolean;
  readonly emailSent: boolean;
  readonly whatsappRedirectReady: boolean;
  readonly whatsappUrl: string | null;
  readonly whatsappMessage: string | null;
  readonly trackingReady: boolean;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
}

export interface LeadSubmissionWorkflowResult extends LeadSubmissionResponse {
  readonly outcome: "success" | "validation_error" | "database_error";
}
