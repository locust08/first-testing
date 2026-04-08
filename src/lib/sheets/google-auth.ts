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

export async function getGoogleSheetsAccessToken(): Promise<string> {
  const refreshToken =
    process.env.GOOGLE_WORKSPACE_OAUTH_REFRESH_TOKEN?.trim() ??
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
    if (typeof accessToken === "string" && accessToken) {
      return accessToken;
    }
  }

  const workspaceToken = process.env.GOOGLE_WORKSPACE_OAUTH_ACCESS_TOKEN?.trim();
  if (workspaceToken) {
    return workspaceToken;
  }

  throw new Error("Missing Google Sheets OAuth credentials.");
}
