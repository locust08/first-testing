import { getAdminEmailConfig } from "@/lib/email/env";
import { buildAdminLeadEmailMessage } from "@/lib/email/template";
import type { LeadDatabaseRow } from "@/types/lead";
import type { AdminEmailDeliveryResult } from "@/types/email";

interface ResendEmailResponse {
  id?: string;
  message?: string;
  error?: string;
}

async function readJson(response: Response): Promise<ResendEmailResponse> {
  const text = await response.text();
  return text ? (JSON.parse(text) as ResendEmailResponse) : {};
}

function buildFailureMessage(reason: string): string {
  return `Admin email notification failed: ${reason}`;
}

export async function sendAdminLeadNotification(
  lead: LeadDatabaseRow,
): Promise<AdminEmailDeliveryResult> {
  const config = getAdminEmailConfig();

  if (!config.configured || !config.apiKey) {
    return {
      emailConfigured: false,
      emailAttempted: false,
      emailSent: false,
      messageId: null,
      warnings: ["Admin email notification skipped because RESEND_API_KEY is missing."],
      errors: [],
    };
  }

  const message = buildAdminLeadEmailMessage(lead);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [config.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
    });

    const json = await readJson(response);

    if (!response.ok) {
      const failureReason =
        json.message ??
        json.error ??
        `Resend request failed with status ${response.status}`;

      return {
        emailConfigured: true,
        emailAttempted: true,
        emailSent: false,
        messageId: null,
        warnings: [],
        errors: [buildFailureMessage(failureReason)],
      };
    }

    return {
      emailConfigured: true,
      emailAttempted: true,
      emailSent: true,
      messageId: json.id ?? null,
      warnings: [],
      errors: [],
    };
  } catch (error) {
    return {
      emailConfigured: true,
      emailAttempted: true,
      emailSent: false,
      messageId: null,
      warnings: [],
      errors: [
        buildFailureMessage(
          error instanceof Error ? error.message : "Unexpected email delivery failure",
        ),
      ],
    };
  }
}
