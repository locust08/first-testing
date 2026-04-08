export type EmailRuntimeEnvironment = "development" | "production";

export interface AdminEmailConfig {
  readonly configured: boolean;
  readonly environment: EmailRuntimeEnvironment;
  readonly apiKey: string | null;
  readonly from: string;
  readonly to: string;
}

export interface AdminLeadEmailMessage {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

export interface AdminEmailDeliveryResult {
  readonly emailConfigured: boolean;
  readonly emailAttempted: boolean;
  readonly emailSent: boolean;
  readonly messageId: string | null;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
}
