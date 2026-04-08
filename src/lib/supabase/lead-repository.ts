import { getSupabaseServerConfig } from "@/lib/supabase/env";
import type { LeadInsertRow, LeadDatabaseRow } from "@/types/lead";

interface SupabaseErrorResponse {
  message?: string;
  details?: string;
  hint?: string;
  code?: string;
}

function buildTablePath(tableName: string): string {
  return encodeURIComponent(tableName);
}

function getSupabaseHeaders(serviceRoleKey: string): HeadersInit {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
}

async function readSupabaseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  return (text ? JSON.parse(text) : []) as T;
}

export async function insertLeadRow(row: LeadInsertRow): Promise<LeadDatabaseRow> {
  const { url, serviceRoleKey, leadsTableName } = getSupabaseServerConfig();
  const response = await fetch(`${url}/rest/v1/${buildTablePath(leadsTableName)}`, {
    method: "POST",
    headers: getSupabaseHeaders(serviceRoleKey),
    body: JSON.stringify(row),
  });

  if (!response.ok) {
    const errorBody = (await readSupabaseJson<SupabaseErrorResponse>(response)) ?? {};
    const message = errorBody.message ?? "Failed to insert lead into Supabase";
    const details = errorBody.details ? ` ${errorBody.details}` : "";
    throw new Error(`${message}${details}`);
  }

  const records = await readSupabaseJson<LeadDatabaseRow[]>(response);
  const inserted = records[0];
  if (!inserted) {
    throw new Error("Supabase insert succeeded but returned no lead record");
  }

  return inserted;
}

export async function updateLeadEmailSentStatus(
  leadId: string,
  emailSent: boolean,
): Promise<LeadDatabaseRow> {
  const { url, serviceRoleKey, leadsTableName } = getSupabaseServerConfig();
  const response = await fetch(
    `${url}/rest/v1/${buildTablePath(leadsTableName)}?id=eq.${encodeURIComponent(leadId)}`,
    {
      method: "PATCH",
      headers: getSupabaseHeaders(serviceRoleKey),
      body: JSON.stringify({ email_sent: emailSent }),
    },
  );

  if (!response.ok) {
    const errorBody = (await readSupabaseJson<SupabaseErrorResponse>(response)) ?? {};
    const message = errorBody.message ?? "Failed to update lead email status in Supabase";
    const details = errorBody.details ? ` ${errorBody.details}` : "";
    throw new Error(`${message}${details}`);
  }

  const records = await readSupabaseJson<LeadDatabaseRow[]>(response);
  const updated = records[0];
  if (!updated) {
    throw new Error("Supabase update succeeded but returned no lead record");
  }

  return updated;
}

export async function updateLeadWorkflowStatus(
  leadId: string,
  patch: Pick<LeadDatabaseRow, "sheet_synced" | "email_sent" | "whatsapp_redirected">,
): Promise<LeadDatabaseRow> {
  const { url, serviceRoleKey, leadsTableName } = getSupabaseServerConfig();
  const response = await fetch(
    `${url}/rest/v1/${buildTablePath(leadsTableName)}?id=eq.${encodeURIComponent(leadId)}`,
    {
      method: "PATCH",
      headers: getSupabaseHeaders(serviceRoleKey),
      body: JSON.stringify(patch),
    },
  );

  if (!response.ok) {
    const errorBody = (await readSupabaseJson<SupabaseErrorResponse>(response)) ?? {};
    const message = errorBody.message ?? "Failed to update lead workflow status in Supabase";
    const details = errorBody.details ? ` ${errorBody.details}` : "";
    throw new Error(`${message}${details}`);
  }

  const records = await readSupabaseJson<LeadDatabaseRow[]>(response);
  const updated = records[0];
  if (!updated) {
    throw new Error("Supabase update succeeded but returned no lead record");
  }

  return updated;
}
