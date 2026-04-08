#!/usr/bin/env node

const DEFAULT_PROJECT_NAME = "<PROJECT_NAME>";
const DEFAULT_GTM_ACCOUNT_ID = "6346744109";
const DEFAULT_GA4_ACCOUNT_ID = "389036374";
const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GTM_API_BASE = "https://tagmanager.googleapis.com/tagmanager/v2";
const GA_API_BASE = "https://analyticsadmin.googleapis.com/v1beta";

function readArg(name, fallback = undefined) {
  const flag = `--${name}`;
  const index = process.argv.indexOf(flag);
  if (index === -1) {
    return fallback;
  }

  const value = process.argv[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }

  return value;
}

function normalizeUrl(value) {
  if (!value) return null;
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }

  return value;
}

async function readJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { raw: text };
  }
}

async function getAccessToken() {
  const workspaceRefreshToken = process.env.GOOGLE_WORKSPACE_OAUTH_REFRESH_TOKEN;
  const refreshToken = workspaceRefreshToken ?? requireEnv("GOOGLE_OAUTH_REFRESH_TOKEN");
  const body = new URLSearchParams({
    client_id: requireEnv("GOOGLE_OAUTH_CLIENT_ID"),
    client_secret: requireEnv("GOOGLE_OAUTH_CLIENT_SECRET"),
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const response = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const json = await readJson(response);
  if (!response.ok) {
    throw new Error(`Google OAuth token exchange failed: ${response.status} ${JSON.stringify(json)}`);
  }

  if (!json.access_token) {
    throw new Error("Google OAuth token exchange did not return an access token.");
  }

  return json.access_token;
}

function createApiClient(accessToken) {
  async function request(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
    });

    const json = await readJson(response);
    if (!response.ok) {
      throw new Error(`Request failed for ${url}: ${response.status} ${JSON.stringify(json)}`);
    }

    return json;
  }

  return { request };
}

function extractId(resourceName) {
  return resourceName.split("/").pop();
}

async function ensureGtmContainer(client, { accountId, projectName, siteUrl }) {
  const list = await client.request(`${GTM_API_BASE}/accounts/${accountId}/containers`);
  const existing = (list.containers ?? []).find((container) => container.name === projectName);
  if (existing) {
    return existing;
  }

  const body = {
    name: projectName,
    usageContext: ["web"],
    ...(siteUrl ? { domainName: [new URL(siteUrl).hostname] } : {}),
  };

  return client.request(`${GTM_API_BASE}/accounts/${accountId}/containers`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

async function ensureGtmWorkspace(client, { accountId, containerId, projectName }) {
  const list = await client.request(`${GTM_API_BASE}/accounts/${accountId}/containers/${containerId}/workspaces`);
  const existing = (list.workspace ?? list.workspaces ?? []).find(
    (workspace) => workspace.name === projectName || workspace.name === "Default Workspace",
  );
  if (existing) {
    return existing;
  }

  return client.request(`${GTM_API_BASE}/accounts/${accountId}/containers/${containerId}/workspaces`, {
    method: "POST",
    body: JSON.stringify({ name: projectName }),
  });
}

async function ensureGa4Property(client, { accountId, projectName, timeZone, currencyCode }) {
  const summaries = await client.request(`${GA_API_BASE}/accountSummaries`);
  const existingSummary = (summaries.accountSummaries ?? []).find((summary) =>
    (summary.propertySummaries ?? []).some((property) => property.displayName === projectName),
  );
  const existingPropertySummary = existingSummary?.propertySummaries?.find(
    (property) => property.displayName === projectName,
  );
  if (existingPropertySummary) {
    return { name: existingPropertySummary.property, displayName: existingPropertySummary.displayName };
  }

  const body = {
    displayName: projectName,
    parent: `accounts/${accountId}`,
    timeZone,
    ...(currencyCode ? { currencyCode } : {}),
  };

  return client.request(`${GA_API_BASE}/properties`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

async function ensureWebStream(client, { propertyName, projectName, siteUrl }) {
  const list = await client.request(`${GA_API_BASE}/${propertyName}/dataStreams`);
  const existing = (list.dataStreams ?? []).find((stream) => stream.displayName === projectName);
  if (existing) {
    const currentDefaultUri = existing.webStreamData?.defaultUri ?? "";
    const nextDefaultUri = normalizeUrl(siteUrl) ?? "https://example.com";
    if (currentDefaultUri !== nextDefaultUri) {
      return client.request(`${GA_API_BASE}/${existing.name}`, {
        method: "PATCH",
        body: JSON.stringify({
          displayName: projectName,
          webStreamData: {
            defaultUri: nextDefaultUri,
          },
        }),
      });
    }

    return existing;
  }

  return client.request(`${GA_API_BASE}/${propertyName}/dataStreams`, {
    method: "POST",
    body: JSON.stringify({
      type: "WEB_DATA_STREAM",
      displayName: projectName,
      webStreamData: {
        defaultUri: normalizeUrl(siteUrl) ?? "https://example.com",
      },
    }),
  });
}

async function main() {
  const projectName = readArg("project-name", process.env.TRACKING_PROJECT_NAME ?? DEFAULT_PROJECT_NAME);
  const gtmAccountId = readArg("gtm-account-id", process.env.GTM_ACCOUNT_ID ?? DEFAULT_GTM_ACCOUNT_ID);
  const ga4AccountId = readArg("ga4-account-id", process.env.GA4_ACCOUNT_ID ?? DEFAULT_GA4_ACCOUNT_ID);
  const providedSiteUrl = normalizeUrl(readArg("site-url", process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL));
  const siteUrl = providedSiteUrl ?? "http://localhost:3000";
  const timeZone = readArg("ga4-time-zone", process.env.GA4_TIME_ZONE ?? "Etc/UTC");
  const currencyCode = readArg("ga4-currency-code", process.env.GA4_CURRENCY_CODE ?? null);

  if (!providedSiteUrl) {
    console.warn("No site URL provided; using http://localhost:3000 as the GA4 web stream default URI.");
  }

  const accessToken = await getAccessToken();
  const client = createApiClient(accessToken);

  const container = await ensureGtmContainer(client, { accountId: gtmAccountId, projectName, siteUrl });
  const containerId = container.containerId ?? extractId(container.name || "");
  const workspace = await ensureGtmWorkspace(client, {
    accountId: gtmAccountId,
    containerId,
    projectName,
  });

  const property = await ensureGa4Property(client, {
    accountId: ga4AccountId,
    projectName,
    timeZone,
    currencyCode,
  });
  const propertyName = property.name ?? property.property ?? `properties/${extractId(property.name || property.property || "")}`;

  const webStream = await ensureWebStream(client, {
    propertyName,
    projectName,
    siteUrl,
  });

  const propertyId = extractId(propertyName);
  const measurementId = webStream?.webStreamData?.measurementId ?? null;

  console.log(JSON.stringify({
    projectName,
    gtmAccountId,
    gtmContainer: {
      name: container.name,
      containerId: container.containerId,
      publicId: container.publicId,
      workspaceId: workspace.workspaceId ?? workspace.name ?? null,
    },
    ga4AccountId,
    ga4Property: {
      name: propertyName,
      propertyId,
      measurementId,
    },
  }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
