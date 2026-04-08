export type TrackingAttributionParamKey =
  | "utm_source"
  | "utm_medium"
  | "utm_campaign"
  | "utm_content"
  | "utm_term"
  | "gclid"
  | "fbclid"
  | "msclkid"
  | "ttclid"
  | "click_id";

export type TrackingAttributionParams = Partial<
  Record<TrackingAttributionParamKey, string>
>;

export interface TrackingPageHistoryEntry {
  readonly page_url: string;
  readonly page_path: string;
  readonly recorded_at: string;
}

export interface TrackingState {
  readonly tracking_session_id: string;
  readonly attribution: TrackingAttributionParams;
  readonly landing_page_url: string | null;
  readonly landing_page_path: string | null;
  readonly referrer: string | null;
  readonly page_url: string;
  readonly page_path: string;
  readonly page_history: readonly TrackingPageHistoryEntry[];
  readonly updated_at: string;
}

export interface TrackingStateInput {
  readonly tracking_session_id?: string;
  readonly attribution?: TrackingAttributionParams;
  readonly landing_page_url?: string | null;
  readonly landing_page_path?: string | null;
  readonly referrer?: string | null;
  readonly page_url: string;
  readonly page_path: string;
  readonly page_history?: readonly TrackingPageHistoryEntry[];
}

export interface TrackingEventPayload {
  readonly event: string;
  readonly [key: string]: unknown;
}

export interface TrackingSuccessEventPayload extends TrackingEventPayload {
  readonly event: "success";
  readonly success_event_id: string;
}

export interface TrackingLeadFormSubmitSuccessPayload extends TrackingEventPayload {
  readonly event: "lead_form_submit_success";
  readonly ga4_event_name: "generate_lead";
  readonly lead_id: string;
  readonly form_name: string;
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
  readonly landing_page_path: string | null;
  readonly page_path: string;
}

export interface TrackingWindow extends Window {
  dataLayer?: TrackingEventPayload[];
  gtag?: (...args: unknown[]) => void;
}
