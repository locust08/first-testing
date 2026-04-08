import { getWhatsAppPhoneNumber } from "@/lib/whatsapp/env";
import type { LeadDatabaseRow } from "@/types/lead";
import type { WhatsAppLeadContext, WhatsAppRedirectData } from "@/types/whatsapp";

function compactList(values: readonly string[]): string {
  return values.map((item) => item.trim()).filter(Boolean).join(", ");
}

function compactValue(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizePhoneNumber(phoneNumber: string): string | null {
  const digits = phoneNumber.replace(/[^\d]/g, "");
  if (digits.length < 6) {
    return null;
  }

  return digits;
}

function formatSourceContext(lead: WhatsAppLeadContext): string[] {
  const parts: string[] = [];

  const landingPage = compactValue(lead.landing_page_path) ?? compactValue(lead.landing_page_url);
  const referrer = compactValue(lead.referrer);
  const utmSource = compactValue(lead.utm_source);
  const clickId = compactValue(lead.click_id);

  if (landingPage) {
    parts.push(`Landing page: ${landingPage}`);
  }

  if (utmSource) {
    parts.push(`Source: ${utmSource}`);
  }

  if (referrer) {
    parts.push(`Referrer: ${referrer}`);
  }

  if (clickId) {
    parts.push(`Click ID: ${clickId}`);
  }

  parts.push(`Current page: ${lead.page_path}`);
  parts.push(`Tracking session: ${lead.tracking_session_id}`);
  return parts;
}

function buildServiceOrProductContext(lead: WhatsAppLeadContext): string[] {
  const parts: string[] = [`Selected service: ${lead.selected_service}`];
  const productNames = compactList(lead.selected_product_names);
  const productIds = compactList(lead.selected_product_ids);

  if (productNames) {
    parts.push(`Products: ${productNames}`);
  } else if (productIds) {
    parts.push(`Product IDs: ${productIds}`);
  }

  return parts;
}

export function buildWhatsAppMessage(context: WhatsAppLeadContext): string {
  const sourceContext = formatSourceContext(context);
  const serviceContext = buildServiceOrProductContext(context);

  return [
    `Hi, this is ${context.name}.`,
    `I'm enquiring about ${context.enquiry_category}.`,
    "",
    "Context:",
    ...serviceContext.map((line) => `- ${line}`),
    "",
    "Source context:",
    ...sourceContext.map((line) => `- ${line}`),
  ].join("\n");
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string | null {
  const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber);
  if (!normalizedPhoneNumber) {
    return null;
  }

  const searchParams = new URLSearchParams({ text: message });
  return `https://wa.me/${normalizedPhoneNumber}?${searchParams.toString()}`;
}

export function buildLeadWhatsAppRedirect(lead: LeadDatabaseRow): WhatsAppRedirectData {
  try {
    const message = buildWhatsAppMessage({
      name: lead.name,
      enquiry_category: lead.enquiry_category,
      selected_service: lead.selected_service,
      selected_product_names: lead.selected_product_names,
      selected_product_ids: lead.selected_product_ids,
      tracking_session_id: lead.tracking_session_id,
      landing_page_url: lead.landing_page_url,
      landing_page_path: lead.landing_page_path,
      page_path: lead.page_path,
      click_id: lead.click_id,
      referrer: lead.referrer,
      utm_source: lead.utm_source,
    });
    const whatsappUrl = buildWhatsAppUrl(getWhatsAppPhoneNumber() ?? "", message);

    if (!whatsappUrl) {
      return {
        whatsappRedirectReady: false,
        whatsappUrl: null,
        whatsappMessage: message,
        warnings: [
          "WhatsApp redirect could not be built because NEXT_PUBLIC_WHATSAPP_PHONE_NUMBER is invalid.",
        ],
        errors: [],
      };
    }

    return {
      whatsappRedirectReady: true,
      whatsappUrl,
      whatsappMessage: message,
      warnings: [],
      errors: [],
    };
  } catch (error) {
    return {
      whatsappRedirectReady: false,
      whatsappUrl: null,
      whatsappMessage: null,
      warnings: [],
      errors: [
        error instanceof Error
          ? `WhatsApp redirect generation failed: ${error.message}`
          : "WhatsApp redirect generation failed",
      ],
    };
  }
}
