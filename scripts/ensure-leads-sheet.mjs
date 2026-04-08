#!/usr/bin/env node

const DEFAULT_SPREADSHEET_ID = "13ihBhitA3yUc5I_IC9Bi58AxLaY88LRLOjnxH6AAQJQ";
const TAB_NAME = "leads_<PROJECT_SLUG>";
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
];

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }

  return value;
}

async function readJson(response) {
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}

function getSpreadsheetId() {
  return (process.env.GOOGLE_SHEETS_ID || DEFAULT_SPREADSHEET_ID).trim();
}

async function getAccessToken() {
  const refreshToken =
    process.env.GOOGLE_WORKSPACE_OAUTH_REFRESH_TOKEN ||
    process.env.GOOGLE_OAUTH_REFRESH_TOKEN;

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
      throw new Error(`Google OAuth token exchange failed: ${response.status} ${JSON.stringify(json)}`);
    }

    if (typeof json.access_token === "string" && json.access_token) {
      return json.access_token;
    }
  }

  const directToken = process.env.GOOGLE_WORKSPACE_OAUTH_ACCESS_TOKEN;
  if (directToken) {
    return directToken;
  }

  throw new Error("Missing Google Sheets OAuth credentials.");
}

async function request(accessToken, path, options = {}) {
  const response = await fetch(`https://sheets.googleapis.com/v4${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const json = await readJson(response);
  if (!response.ok) {
    throw new Error(`Google Sheets API request failed: ${response.status} ${JSON.stringify(json)}`);
  }

  return json;
}

function escapeRange(tabName) {
  return `'${tabName.replace(/'/g, "''")}'`;
}

async function main() {
  const accessToken = await getAccessToken();
  const spreadsheetId = getSpreadsheetId();

  const spreadsheet = await request(
    accessToken,
    `/spreadsheets/${spreadsheetId}?includeGridData=false&fields=sheets.properties`,
  );
  const tabExists = (spreadsheet.sheets || []).some((sheet) => sheet.properties?.title === TAB_NAME);

  if (!tabExists) {
    await request(accessToken, `/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: "POST",
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: TAB_NAME,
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
  }

  const headerRange = `${escapeRange(TAB_NAME)}!1:1`;
  const headerResponse = await request(
    accessToken,
    `/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(headerRange)}?majorDimension=ROWS`,
  );
  const currentHeaders = headerResponse.values?.[0] || [];
  const matches =
    currentHeaders.length === HEADERS.length &&
    HEADERS.every((header, index) => currentHeaders[index] === header);

  if (!matches) {
    await request(
      accessToken,
      `/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(headerRange)}?valueInputOption=RAW`,
      {
        method: "PUT",
        body: JSON.stringify({ values: [HEADERS] }),
      },
    );
  }

  console.log(
    JSON.stringify(
      {
        spreadsheetId,
        tabName: TAB_NAME,
        createdTab: !tabExists,
        headersReady: true,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
