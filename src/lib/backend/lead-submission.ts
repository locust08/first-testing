import { sendAdminLeadNotification } from "@/lib/email";
import { syncLeadToGoogleSheets } from "@/lib/sheets";
import { buildLeadWhatsAppRedirect } from "@/lib/whatsapp";
import {
  insertLeadRow,
  updateLeadWorkflowStatus,
} from "@/lib/supabase/lead-repository";
import { validateLeadSubmission } from "@/lib/supabase/lead-sanitizer";
import type {
  LeadDatabaseRow,
  LeadSubmissionResponse,
  LeadSubmissionWorkflowResult,
} from "@/types/lead";

function createWorkflowResult(
  response: LeadSubmissionResponse,
  outcome: LeadSubmissionWorkflowResult["outcome"],
): LeadSubmissionWorkflowResult {
  return {
    outcome,
    ...response,
  };
}

function createEmptyResponse(errors: string[] = []): LeadSubmissionResponse {
  return {
    leadSaved: false,
    leadId: null,
    sheetSynced: false,
    emailSent: false,
    whatsappRedirectReady: false,
    whatsappUrl: null,
    whatsappMessage: null,
    trackingReady: false,
    warnings: [],
    errors,
  };
}

function buildTrackingReady(record: LeadDatabaseRow): boolean {
  return Boolean(
    record.tracking_session_id ||
      record.landing_page_url ||
      record.landing_page_path ||
      record.page_url ||
      record.page_path ||
      record.referrer,
  );
}

function collectMessages(sections: readonly (readonly string[])[]): string[] {
  return sections.flatMap((section) => section.filter(Boolean));
}

export async function submitLead(
  rawPayload: unknown,
): Promise<LeadSubmissionWorkflowResult> {
  const validation = validateLeadSubmission(rawPayload);
  if (!validation.ok) {
    return createWorkflowResult(createEmptyResponse([...validation.errors]), "validation_error");
  }

  let record: LeadDatabaseRow;
  try {
    record = await insertLeadRow(validation.value);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save lead to Supabase";
    return createWorkflowResult(
      createEmptyResponse([...validation.warnings, message]),
      "database_error",
    );
  }

  const initialSheetSyncResult = await syncLeadToGoogleSheets(record);
  const emailResult = await sendAdminLeadNotification(record);
  const whatsappResult = buildLeadWhatsAppRedirect(record);
  const trackingReady = buildTrackingReady(record);
  const warnings = collectMessages([
    validation.warnings,
    initialSheetSyncResult.ok
      ? initialSheetSyncResult.warnings
      : initialSheetSyncResult.errors,
    emailResult.warnings,
    emailResult.errors,
    whatsappResult.warnings,
    whatsappResult.errors,
  ]);
  let finalSheetSyncResult = initialSheetSyncResult;

  try {
    const updatedRecord = await updateLeadWorkflowStatus(record.id, {
      sheet_synced: initialSheetSyncResult.ok,
      email_sent: emailResult.emailSent,
      whatsapp_redirected: whatsappResult.whatsappRedirectReady,
    });

    finalSheetSyncResult = await syncLeadToGoogleSheets(updatedRecord);
    warnings.push(
      ...(finalSheetSyncResult.ok
        ? finalSheetSyncResult.warnings
        : finalSheetSyncResult.errors),
    );
  } catch (error) {
    warnings.push(
      error instanceof Error
        ? `Lead workflow status update failed: ${error.message}`
        : "Lead workflow status update failed",
    );
  }

  return createWorkflowResult(
    {
      leadSaved: true,
      leadId: record.id,
      sheetSynced: finalSheetSyncResult.ok,
      emailSent: emailResult.emailSent,
      whatsappRedirectReady: whatsappResult.whatsappRedirectReady,
      whatsappUrl: whatsappResult.whatsappUrl,
      whatsappMessage: whatsappResult.whatsappMessage,
      trackingReady,
      warnings,
      errors: [],
    },
    "success",
  );
}

export function toLeadSubmissionResponse(
  result: LeadSubmissionWorkflowResult,
): LeadSubmissionResponse {
  return {
    leadSaved: result.leadSaved,
    leadId: result.leadId,
    sheetSynced: result.sheetSynced,
    emailSent: result.emailSent,
    whatsappRedirectReady: result.whatsappRedirectReady,
    whatsappUrl: result.whatsappUrl,
    whatsappMessage: result.whatsappMessage,
    trackingReady: result.trackingReady,
    warnings: result.warnings,
    errors: result.errors,
  };
}

export function createLeadFailureResponse(errors: string[]): LeadSubmissionWorkflowResult {
  return createWorkflowResult(createEmptyResponse(errors), "database_error");
}
