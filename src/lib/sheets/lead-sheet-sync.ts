import {
  GOOGLE_SHEETS_API_BASE,
  GOOGLE_SHEETS_HEADERS,
  GOOGLE_SHEETS_TAB_NAME,
  getGoogleSheetsSpreadsheetId,
} from "@/lib/sheets/constants";
import { getGoogleSheetsAccessToken } from "@/lib/sheets/google-auth";
import type { LeadDatabaseRow } from "@/types/lead";
import type { GoogleSheetsSyncAction, GoogleSheetsSyncResult } from "@/types/sheets";

interface GoogleSheetsResponse {
  spreadsheetId?: string;
  values?: string[][];
  sheets?: Array<{
    properties?: {
      sheetId?: number;
      title?: string;
      gridProperties?: {
        rowCount?: number;
        columnCount?: number;
        frozenRowCount?: number;
      };
    };
  }>;
  data?: {
    updates?: {
      updatedRows?: number;
      updatedColumns?: number;
      updatedCells?: number;
      updatedRange?: string;
    };
  };
}

function escapeSheetRange(tabName: string): string {
  return `'${tabName.replace(/'/g, "''")}'`;
}

function columnIndexToLetter(index: number): string {
  let result = "";
  let current = index + 1;

  while (current > 0) {
    const remainder = (current - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    current = Math.floor((current - 1) / 26);
  }

  return result;
}

function toCellValue(value: unknown): string {
  if (value == null) {
    return "";
  }

  if (Array.isArray(value)) {
    return JSON.stringify(value);
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

function buildRowValues(lead: LeadDatabaseRow, sheetSynced: boolean): string[] {
  return [
    lead.id,
    lead.created_at,
    lead.name,
    lead.phone,
    lead.email,
    lead.message,
    lead.form_name,
    lead.enquiry_category,
    lead.selected_service,
    toCellValue(lead.selected_product_ids),
    toCellValue(lead.selected_product_names),
    lead.utm_source ?? "",
    lead.utm_medium ?? "",
    lead.utm_campaign ?? "",
    lead.utm_content ?? "",
    lead.utm_term ?? "",
    lead.gclid ?? "",
    lead.fbclid ?? "",
    lead.msclkid ?? "",
    lead.ttclid ?? "",
    lead.click_id ?? "",
    lead.tracking_session_id,
    lead.landing_page_url ?? "",
    lead.landing_page_path ?? "",
    lead.page_url,
    lead.page_path,
    toCellValue(lead.page_history),
    lead.referrer ?? "",
    lead.user_agent ?? "",
    String(sheetSynced),
    String(Boolean(lead.email_sent)),
    String(Boolean(lead.whatsapp_redirected)),
  ];
}

function createHeadersRequest(headers: readonly string[]): { values: string[][] } {
  return { values: [headers.slice()] };
}

async function readJson(response: Response): Promise<GoogleSheetsResponse> {
  const text = await response.text();
  return text ? (JSON.parse(text) as GoogleSheetsResponse) : {};
}

async function googleSheetsRequest(
  accessToken: string,
  path: string,
  options: RequestInit = {},
): Promise<GoogleSheetsResponse> {
  const response = await fetch(`${GOOGLE_SHEETS_API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  const json = await readJson(response);
  if (!response.ok) {
    throw new Error(`Google Sheets API request failed: ${response.status} ${JSON.stringify(json)}`);
  }

  return json;
}

async function getSpreadsheet(accessToken: string) {
  return googleSheetsRequest(
    accessToken,
    `/spreadsheets/${getGoogleSheetsSpreadsheetId()}?includeGridData=false&fields=spreadsheetId,sheets.properties`,
  );
}

async function ensureTab(accessToken: string): Promise<GoogleSheetsSyncAction> {
  const spreadsheet = await getSpreadsheet(accessToken);
  const sheets = spreadsheet.sheets ?? [];
  const tabExists = sheets.some((sheet) => sheet.properties?.title === GOOGLE_SHEETS_TAB_NAME);

  if (tabExists) {
    return "unchanged";
  }

  await googleSheetsRequest(accessToken, `/spreadsheets/${getGoogleSheetsSpreadsheetId()}:batchUpdate`, {
    method: "POST",
    body: JSON.stringify({
      requests: [
        {
          addSheet: {
            properties: {
              title: GOOGLE_SHEETS_TAB_NAME,
              gridProperties: {
                rowCount: 1000,
                columnCount: GOOGLE_SHEETS_HEADERS.length,
                frozenRowCount: 1,
              },
            },
          },
        },
      ],
    }),
  });

  return "created_tab";
}

async function ensureHeaders(accessToken: string): Promise<GoogleSheetsSyncAction> {
  const range = `${escapeSheetRange(GOOGLE_SHEETS_TAB_NAME)}!1:1`;
  const response = await googleSheetsRequest(
    accessToken,
    `/spreadsheets/${getGoogleSheetsSpreadsheetId()}/values/${encodeURIComponent(range)}?majorDimension=ROWS`,
  );
  const currentHeaders = response.values?.[0] ?? [];
  const matches =
    currentHeaders.length === GOOGLE_SHEETS_HEADERS.length &&
    GOOGLE_SHEETS_HEADERS.every((header, index) => currentHeaders[index] === header);

  if (matches) {
    return "unchanged";
  }

  const action = currentHeaders.length === 0 ? "created_headers" : "updated_headers";
  await googleSheetsRequest(
    accessToken,
    `/spreadsheets/${getGoogleSheetsSpreadsheetId()}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    {
      method: "PUT",
      body: JSON.stringify(createHeadersRequest(GOOGLE_SHEETS_HEADERS)),
    },
  );

  return action;
}

async function findExistingRowNumber(
  accessToken: string,
  leadId: string,
): Promise<{ rowNumber: number | null; rowCount: number }> {
  const range = `${escapeSheetRange(GOOGLE_SHEETS_TAB_NAME)}!A2:A`;
  const response = await googleSheetsRequest(
    accessToken,
    `/spreadsheets/${getGoogleSheetsSpreadsheetId()}/values/${encodeURIComponent(range)}?majorDimension=ROWS`,
  );
  const rows = response.values ?? [];

  for (let index = 0; index < rows.length; index += 1) {
    if (rows[index]?.[0] === leadId) {
      return {
        rowNumber: index + 2,
        rowCount: rows.length,
      };
    }
  }

  return {
    rowNumber: null,
    rowCount: rows.length,
  };
}

async function appendRow(
  accessToken: string,
  rowValues: string[],
  nextRowNumber: number,
): Promise<number> {
  const range = `${escapeSheetRange(GOOGLE_SHEETS_TAB_NAME)}!A:${columnIndexToLetter(
    GOOGLE_SHEETS_HEADERS.length - 1,
  )}`;
  const response = await googleSheetsRequest(
    accessToken,
    `/spreadsheets/${getGoogleSheetsSpreadsheetId()}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      body: JSON.stringify({ values: [rowValues] }),
    },
  );

  const updatedRange = response.data?.updates?.updatedRange;
  if (updatedRange) {
    const match = updatedRange.match(/![A-Z]+(\d+):/);
    if (match?.[1]) {
      return Number.parseInt(match[1], 10);
    }
  }

  const updatedRows = response.data?.updates?.updatedRows ?? 0;
  return updatedRows > 0 ? nextRowNumber : 0;
}

async function updateRow(accessToken: string, rowNumber: number, rowValues: string[]): Promise<number> {
  const range = `${escapeSheetRange(GOOGLE_SHEETS_TAB_NAME)}!A${rowNumber}:${columnIndexToLetter(
    GOOGLE_SHEETS_HEADERS.length - 1,
  )}${rowNumber}`;

  await googleSheetsRequest(
    accessToken,
    `/spreadsheets/${getGoogleSheetsSpreadsheetId()}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    {
      method: "PUT",
      body: JSON.stringify({ values: [rowValues] }),
    },
  );

  return rowNumber;
}

export async function syncLeadToGoogleSheets(
  lead: LeadDatabaseRow,
): Promise<GoogleSheetsSyncResult> {
  const warnings: string[] = [];

  try {
    const accessToken = await getGoogleSheetsAccessToken();
    const tabAction = await ensureTab(accessToken);
    const headerAction = await ensureHeaders(accessToken);
    const rowLookup = await findExistingRowNumber(accessToken, lead.id);
    const rowValues = buildRowValues(lead, true);

    const rowNumber =
      rowLookup.rowNumber != null
        ? await updateRow(accessToken, rowLookup.rowNumber, rowValues)
        : await appendRow(accessToken, rowValues, rowLookup.rowCount + 2);

    return {
      ok: true,
      action:
        rowLookup.rowNumber != null
          ? "updated_row"
          : tabAction === "created_tab"
            ? "created_tab"
            : headerAction === "created_headers" || headerAction === "updated_headers"
              ? headerAction
              : "appended_row",
      spreadsheetId: getGoogleSheetsSpreadsheetId(),
      tabName: GOOGLE_SHEETS_TAB_NAME,
      rowNumber,
      warnings,
      errors: [],
    };
  } catch (error) {
    return {
      ok: false,
      action: "unchanged",
      spreadsheetId: getGoogleSheetsSpreadsheetId(),
      tabName: GOOGLE_SHEETS_TAB_NAME,
      rowNumber: null,
      warnings,
      errors: [error instanceof Error ? error.message : "Google Sheets sync failed"],
    };
  }
}
