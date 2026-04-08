const DEFAULT_SPREADSHEET_ID = "13ihBhitA3yUc5I_IC9Bi58AxLaY88LRLOjnxH6AAQJQ";
const DEFAULT_TAB_NAME = "leads_<PROJECT_SLUG>";

const HEADERS = [
  "id",
  "created_at",
  "name",
  "phone",
  "email",
  "message",
  "form_name",
  "enquiry_category",
  "selected_service",
  "selected_product_ids",
  "selected_product_names",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "fbclid",
  "msclkid",
  "ttclid",
  "click_id",
  "tracking_session_id",
  "landing_page_url",
  "landing_page_path",
  "page_url",
  "page_path",
  "page_history",
  "referrer",
  "user_agent",
  "sheet_synced",
  "email_sent",
  "whatsapp_redirected",
] as const;

const ROWS = [
  [
    "lead_demo_001",
    "2026-04-03T08:00:00.000Z",
    "Aina Tan",
    "+60 12-345 6789",
    "aina.tan@example.com",
    "Interested in the starter package and wants a callback.",
    "contact_form",
    "sales",
    "Starter Package",
    '["starter-kit"]',
    '["Starter Kit"]',
    "google",
    "cpc",
    "spring_launch",
    "hero_banner",
    "lead_form",
    "Cj0KCQiA",
    "",
    "",
    "",
    "click_abc_001",
    "sess_demo_001",
    "https://example.com/landing",
    "/landing",
    "https://example.com/landing?utm_source=google",
    "/landing",
    '["/","/landing"]',
    "https://google.com",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    "true",
    "false",
    "false",
  ],
  [
    "lead_demo_002",
    "2026-04-03T08:05:00.000Z",
    "Daniel Lim",
    "+60 17-222 3344",
    "daniel.lim@example.com",
    "Wants pricing for the premium package.",
    "pricing_form",
    "pricing",
    "Premium Package",
    '["premium-kit","addon-support"]',
    '["Premium Kit","Addon Support"]',
    "facebook",
    "paid_social",
    "retargeting_q2",
    "carousel_2",
    "pricing_cta",
    "",
    "FB.1.1700000000.1234567890",
    "",
    "",
    "click_abc_002",
    "sess_demo_002",
    "https://example.com/pricing",
    "/pricing",
    "https://example.com/pricing?utm_source=facebook",
    "/pricing",
    '["/","/pricing"]',
    "https://facebook.com",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    "true",
    "true",
    "false",
  ],
  [
    "lead_demo_003",
    "2026-04-03T08:10:00.000Z",
    "Mei Chen",
    "+60 19-778 8899",
    "mei.chen@example.com",
    "Requested a demo and asked about implementation timeline.",
    "demo_request",
    "product",
    "Enterprise Package",
    '["enterprise-suite"]',
    '["Enterprise Suite"]',
    "linkedin",
    "organic_social",
    "enterprise_push",
    "case_study",
    "demo_slot",
    "",
    "",
    "",
    "MCL.1.1710000000.0987654321",
    "click_abc_003",
    "sess_demo_003",
    "https://example.com/demo",
    "/demo",
    "https://example.com/demo?utm_source=linkedin",
    "/demo",
    '["/","/demo","/contact"]',
    "https://linkedin.com",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_3 like Mac OS X)",
    "true",
    "false",
    "true",
  ],
  [
    "lead_demo_004",
    "2026-04-03T08:15:00.000Z",
    "Nabil Rahman",
    "+60 13-909 1122",
    "nabil.rahman@example.com",
    "Asked for a quote after viewing the services page.",
    "quote_form",
    "quote",
    "Custom Package",
    '["custom-scope"]',
    '["Custom Scope"]',
    "direct",
    "none",
    "website_quote",
    "services_section",
    "quote_button",
    "",
    "",
    "",
    "tt.1.1720000000.1122334455",
    "click_abc_004",
    "sess_demo_004",
    "https://example.com/services",
    "/services",
    "https://example.com/services",
    "/services",
    '["/","/services","/quote"]',
    "https://example.com",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:124.0) Gecko/20100101 Firefox/124.0",
    "true",
    "false",
    "false",
  ],
] as const;

type SheetRow = readonly string[];

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }

  return value;
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

function getSpreadsheetId(): string {
  return (process.env.GOOGLE_SHEETS_ID?.trim() || DEFAULT_SPREADSHEET_ID).trim();
}

function getSheetId(): number | null {
  const raw = process.env.GOOGLE_SHEETS_TAB_ID?.trim();
  if (!raw) {
    return null;
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error("GOOGLE_SHEETS_TAB_ID must be a number if provided.");
  }

  return parsed;
}

function getTabName(): string {
  return (process.env.GOOGLE_SHEETS_TAB_NAME?.trim() || DEFAULT_TAB_NAME).trim();
}

function escapeSheetName(tabName: string): string {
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

async function getAccessToken(): Promise<string> {
  const refreshToken =
    process.env.GOOGLE_WORKSPACE_OAUTH_REFRESH_TOKEN?.trim() ||
    process.env.GOOGLE_OAUTH_REFRESH_TOKEN?.trim();

  if (refreshToken) {
    const body = new URLSearchParams({
      client_id: requireEnv("GOOGLE_OAUTH_CLIENT_ID"),
      client_secret: requireEnv("GOOGLE_OAUTH_CLIENT_SECRET"),
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    });

    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });

    const json = await readJson(response);
    if (!response.ok) {
      throw new Error(
        `Google OAuth token exchange failed: ${response.status} ${JSON.stringify(json)}`,
      );
    }

    const accessToken = json.access_token;
    if (typeof accessToken !== "string" || !accessToken) {
      throw new Error("Google OAuth token exchange did not return an access token.");
    }

    return accessToken;
  }

  const directToken = process.env.GOOGLE_WORKSPACE_OAUTH_ACCESS_TOKEN?.trim();
  if (directToken) {
    return directToken;
  }

  throw new Error("Missing Google Sheets OAuth credentials.");
}

async function googleSheetsRequest(
  accessToken: string,
  path: string,
  options: RequestInit = {},
): Promise<Record<string, unknown>> {
  const response = await fetch(`https://sheets.googleapis.com/v4${path}`, {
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

async function ensureTab(
  accessToken: string,
  spreadsheetId: string,
  sheetId: number | null,
  tabName: string,
): Promise<void> {
  const spreadsheet = await googleSheetsRequest(
    accessToken,
    `/spreadsheets/${spreadsheetId}?includeGridData=false&fields=sheets.properties`,
  );

  const sheets =
    (spreadsheet.sheets as Array<{ properties?: { sheetId?: number; title?: string } }> | undefined) ??
    [];
  const existingByTitle = sheets.find((sheet) => sheet.properties?.title === tabName);
  if (existingByTitle) {
    return;
  }

  if (sheetId === null) {
    await googleSheetsRequest(accessToken, `/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: "POST",
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: tabName,
                gridProperties: {
                  rowCount: 1000,
                  columnCount: HEADERS.length,
                  frozenRowCount: 1,
                },
              },
            },
          },
        ],
      }),
    });
    return;
  }

  const currentSheet = sheets.find((sheet) => sheet.properties?.sheetId === sheetId);
  if (!currentSheet) {
    throw new Error(`Could not find sheetId ${sheetId} in spreadsheet ${spreadsheetId}.`);
  }

  await googleSheetsRequest(accessToken, `/spreadsheets/${spreadsheetId}:batchUpdate`, {
    method: "POST",
    body: JSON.stringify({
      requests: [
        {
          updateSheetProperties: {
            properties: {
              sheetId,
              title: tabName,
              gridProperties: {
                rowCount: 1000,
                columnCount: HEADERS.length,
                frozenRowCount: 1,
              },
            },
            fields: "title,gridProperties.rowCount,gridProperties.columnCount,gridProperties.frozenRowCount",
          },
        },
      ],
    }),
  });
}

async function clearTab(accessToken: string, spreadsheetId: string, tabName: string): Promise<void> {
  const escapedTab = escapeSheetName(tabName);
  const clearRange = `${escapedTab}!A:ZZ`;

  await googleSheetsRequest(
    accessToken,
    `/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(clearRange)}:clear`,
    { method: "POST" },
  );
}

async function writeMatrix(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  matrix: readonly SheetRow[],
): Promise<void> {
  const escapedTab = escapeSheetName(tabName);
  const lastColumn = columnIndexToLetter(HEADERS.length - 1);
  const targetRange = `${escapedTab}!A1:${lastColumn}${matrix.length}`;

  await googleSheetsRequest(
    accessToken,
    `/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(targetRange)}?valueInputOption=RAW`,
    {
      method: "PUT",
      body: JSON.stringify({ values: matrix }),
    },
  );
}

async function main(): Promise<void> {
  const spreadsheetId = getSpreadsheetId();
  const sheetId = getSheetId();
  const tabName = getTabName();
  const accessToken = await getAccessToken();

  await ensureTab(accessToken, spreadsheetId, sheetId, tabName);
  await clearTab(accessToken, spreadsheetId, tabName);
  await writeMatrix(accessToken, spreadsheetId, tabName, [HEADERS, ...ROWS]);

  console.log(
    JSON.stringify(
      {
        spreadsheetId,
        tabName,
        sheetId,
        headersWritten: HEADERS.length,
        rowsWritten: ROWS.length,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
