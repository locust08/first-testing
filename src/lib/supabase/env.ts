import { LEADS_RESOURCE_NAME } from "@/lib/utils/project-template";
import type { LeadDatabaseTableName } from "@/types/lead";

export interface SupabaseServerConfig {
  readonly url: string;
  readonly serviceRoleKey: string;
  readonly leadsTableName: LeadDatabaseTableName;
}

export function getSupabaseServerConfig(): SupabaseServerConfig {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url) {
    throw new Error("Missing SUPABASE_URL");
  }

  if (!serviceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  }

  return {
    url,
    serviceRoleKey,
    leadsTableName: LEADS_RESOURCE_NAME,
  };
}
