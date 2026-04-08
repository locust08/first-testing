import type { LeadDatabaseRow } from "@/types/lead";
import type { AdminLeadEmailMessage } from "@/types/email";

interface EmailSectionRow {
  readonly label: string;
  readonly value: string;
}

interface EmailSection {
  readonly title: string;
  readonly rows: readonly EmailSectionRow[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatValue(value: string | null | undefined, fallback = "Not provided"): string {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function formatList(values: readonly string[] | null | undefined): string {
  if (!values || values.length === 0) {
    return "None";
  }

  return values.join(", ");
}

function formatPageHistory(history: LeadDatabaseRow["page_history"]): string {
  if (!history || history.length === 0) {
    return "None";
  }

  return history
    .map(
      (entry, index) =>
        `${index + 1}. ${entry.page_path} | ${entry.page_url} | ${entry.recorded_at}`,
    )
    .join("\n");
}

function buildSections(lead: LeadDatabaseRow): readonly EmailSection[] {
  return [
    {
      title: "Lead summary",
      rows: [
        { label: "Lead ID", value: lead.id },
        { label: "Created at", value: lead.created_at },
        { label: "Email status", value: String(Boolean(lead.email_sent)) },
        { label: "Sheet status", value: String(Boolean(lead.sheet_synced)) },
        { label: "WhatsApp redirect", value: String(Boolean(lead.whatsapp_redirected)) },
      ],
    },
    {
      title: "Contact details",
      rows: [
        { label: "Name", value: lead.name },
        { label: "Email", value: lead.email },
        { label: "Phone", value: lead.phone },
      ],
    },
    {
      title: "Form details",
      rows: [
        { label: "Form name", value: lead.form_name },
        { label: "Message", value: lead.message },
      ],
    },
    {
      title: "Enquiry / service / product data",
      rows: [
        { label: "Enquiry category", value: lead.enquiry_category },
        { label: "Selected service", value: lead.selected_service },
        { label: "Selected product IDs", value: formatList(lead.selected_product_ids) },
        { label: "Selected product names", value: formatList(lead.selected_product_names) },
      ],
    },
    {
      title: "UTM fields",
      rows: [
        { label: "utm_source", value: formatValue(lead.utm_source) },
        { label: "utm_medium", value: formatValue(lead.utm_medium) },
        { label: "utm_campaign", value: formatValue(lead.utm_campaign) },
        { label: "utm_content", value: formatValue(lead.utm_content) },
        { label: "utm_term", value: formatValue(lead.utm_term) },
      ],
    },
    {
      title: "Click IDs",
      rows: [
        { label: "gclid", value: formatValue(lead.gclid) },
        { label: "fbclid", value: formatValue(lead.fbclid) },
        { label: "msclkid", value: formatValue(lead.msclkid) },
        { label: "ttclid", value: formatValue(lead.ttclid) },
        { label: "click_id", value: formatValue(lead.click_id) },
      ],
    },
    {
      title: "Tracking context",
      rows: [
        { label: "tracking_session_id", value: lead.tracking_session_id },
        { label: "landing_page_url", value: formatValue(lead.landing_page_url) },
        { label: "page_path", value: lead.page_path },
        { label: "page_history", value: formatPageHistory(lead.page_history) },
        { label: "referrer", value: formatValue(lead.referrer) },
        { label: "page_url", value: lead.page_url },
      ],
    },
  ];
}

function renderPlainTextSection(section: EmailSection): string {
  const rows = section.rows.map((row) => `${row.label}: ${row.value}`).join("\n");
  return `${section.title}\n${rows}`;
}

function renderHtmlSection(section: EmailSection): string {
  const rows = section.rows
    .map(
      (row) => `
        <tr>
          <th style="padding:8px 12px;text-align:left;vertical-align:top;border:1px solid #e5e7eb;background:#f9fafb;">
            ${escapeHtml(row.label)}
          </th>
          <td style="padding:8px 12px;vertical-align:top;border:1px solid #e5e7eb;white-space:pre-wrap;">
            ${escapeHtml(row.value)}
          </td>
        </tr>`,
    )
    .join("");

  return `
    <section style="margin:0 0 24px;">
      <h2 style="margin:0 0 12px;font-size:16px;line-height:24px;color:#111827;">${escapeHtml(section.title)}</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px;line-height:20px;">
        <tbody>
          ${rows}
        </tbody>
      </table>
    </section>`;
}

export function buildAdminLeadEmailMessage(lead: LeadDatabaseRow): AdminLeadEmailMessage {
  const sections = buildSections(lead);
  const subject = `New lead: ${lead.name} from ${lead.form_name}`;
  const text = [
    `New lead notification for ${lead.form_name}`,
    `Submitted by: ${lead.name} <${lead.email}>`,
    `Lead ID: ${lead.id}`,
    "",
    ...sections.map(renderPlainTextSection),
  ].join("\n\n");
  const htmlSections = sections.map(renderHtmlSection).join("");

  const html = `
    <div style="font-family:Arial,sans-serif;color:#111827;background:#ffffff;padding:24px;">
      <h1 style="margin:0 0 12px;font-size:24px;line-height:32px;">New lead notification</h1>
      <p style="margin:0 0 24px;font-size:14px;line-height:20px;color:#4b5563;">
        Submitted by <strong>${escapeHtml(lead.name)}</strong> &lt;${escapeHtml(lead.email)}&gt; from
        <strong>${escapeHtml(lead.form_name)}</strong>.
      </p>
      ${htmlSections}
    </div>`.trim();

  return {
    subject,
    text,
    html,
  };
}
