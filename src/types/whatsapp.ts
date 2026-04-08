export interface WhatsAppLeadContext {
  readonly name: string;
  readonly enquiry_category: string;
  readonly selected_service: string;
  readonly selected_product_names: readonly string[];
  readonly selected_product_ids: readonly string[];
  readonly tracking_session_id: string;
  readonly landing_page_url: string | null;
  readonly landing_page_path: string | null;
  readonly page_path: string;
  readonly click_id: string | null;
  readonly referrer: string | null;
  readonly utm_source: string | null;
}

export interface WhatsAppRedirectData {
  readonly whatsappRedirectReady: boolean;
  readonly whatsappUrl: string | null;
  readonly whatsappMessage: string | null;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
}
