import type { AdminEmailConfig, EmailRuntimeEnvironment } from "@/types/email";

const DEFAULT_FROM_ADDRESS = "no-reply@example.com" as const;
const DEFAULT_TO_ADDRESS = "ava@locus-t.com.my" as const;
const DISPLAY_NAME = "Alphaonlineclass" as const;

function getRuntimeEnvironment(): EmailRuntimeEnvironment {
  return process.env.NODE_ENV === "production" ? "production" : "development";
}

function formatFromAddress(value: string): string {
  const normalized = value.trim();
  if (!normalized) {
    return `${DISPLAY_NAME} <${DEFAULT_FROM_ADDRESS}>`;
  }

  if (normalized.includes("<") && normalized.includes(">")) {
    return normalized;
  }

  return `${DISPLAY_NAME} <${normalized}>`;
}

export function getAdminEmailConfig(): AdminEmailConfig {
  const environment = getRuntimeEnvironment();
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? null;
  const fromAddress =
    environment === "production"
      ? process.env.RESEND_FROM_EMAIL_PROD?.trim() ?? DEFAULT_FROM_ADDRESS
      : process.env.RESEND_FROM_EMAIL_DEV?.trim() ?? DEFAULT_FROM_ADDRESS;
  const toAddress =
    environment === "production"
      ? process.env.RESEND_TO_EMAIL_PROD?.trim() ?? DEFAULT_TO_ADDRESS
      : process.env.RESEND_TO_EMAIL_DEV?.trim() ?? DEFAULT_TO_ADDRESS;

  return {
    configured: Boolean(apiKey),
    environment,
    apiKey,
    from: formatFromAddress(fromAddress),
    to: toAddress,
  };
}
