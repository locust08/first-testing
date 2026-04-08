import {
  TRACKING_ATTRIBUTION_PARAM_KEYS,
  TRACKING_COOKIE_MAX_AGE_SECONDS,
  TRACKING_MAX_PAGE_HISTORY,
  TRACKING_SESSION_ID_KEY,
  TRACKING_STORAGE_KEY,
} from "@/lib/tracking/constants";
import type {
  TrackingAttributionParams,
  TrackingPageHistoryEntry,
  TrackingState,
  TrackingStateInput,
} from "@/types/tracking";

const cookiePath = "/";

function isNonEmpty(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function safeJsonParse<T>(value: string | null): T | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function getSessionStorageState(): TrackingState | null {
  if (typeof window === "undefined") {
    return null;
  }

  return safeJsonParse<TrackingState>(window.sessionStorage.getItem(TRACKING_STORAGE_KEY));
}

export function setSessionStorageState(state: TrackingState): void {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(TRACKING_STORAGE_KEY, JSON.stringify(state));
}

export function getCookieValue(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`));

  if (!cookie) {
    return null;
  }

  return decodeURIComponent(cookie.slice(name.length + 1));
}

export function setCookieValue(name: string, value: string): void {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = [
    `${name}=${encodeURIComponent(value)}`,
    `Max-Age=${TRACKING_COOKIE_MAX_AGE_SECONDS}`,
    "Path=" + cookiePath,
    "SameSite=Lax",
  ].join("; ");
}

export function getTrackingStateFromStorage(): TrackingState | null {
  const sessionState = getSessionStorageState();
  if (sessionState) {
    return sessionState;
  }

  return safeJsonParse<TrackingState>(getCookieValue(TRACKING_STORAGE_KEY));
}

export function setTrackingState(state: TrackingState): void {
  setSessionStorageState(state);
  setCookieValue(TRACKING_STORAGE_KEY, JSON.stringify(state));
  setCookieValue(TRACKING_SESSION_ID_KEY, state.tracking_session_id);
}

export function createTrackingSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `tracking_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateTrackingSessionId(existingId?: string | null): string {
  if (isNonEmpty(existingId)) {
    return existingId;
  }

  return getCookieValue(TRACKING_SESSION_ID_KEY) ?? createTrackingSessionId();
}

export function captureAttributionParams(url: URL): TrackingAttributionParams {
  const params: TrackingAttributionParams = {};

  for (const key of TRACKING_ATTRIBUTION_PARAM_KEYS) {
    const value = url.searchParams.get(key);
    if (isNonEmpty(value)) {
      params[key] = value;
    }
  }

  return params;
}

export function mergeAttributionParams(
  previous: TrackingAttributionParams | undefined,
  next: TrackingAttributionParams,
): TrackingAttributionParams {
  const merged: TrackingAttributionParams = { ...(previous ?? {}) };

  for (const key of TRACKING_ATTRIBUTION_PARAM_KEYS) {
    if (!isNonEmpty(merged[key]) && isNonEmpty(next[key])) {
      merged[key] = next[key];
    }
  }

  return merged;
}

export function appendPageHistory(
  history: readonly TrackingPageHistoryEntry[] | undefined,
  entry: TrackingPageHistoryEntry,
): TrackingPageHistoryEntry[] {
  const current = [...(history ?? [])];
  const lastEntry = current[current.length - 1];

  if (lastEntry?.page_path === entry.page_path && lastEntry?.page_url === entry.page_url) {
    return current;
  }

  current.push(entry);

  if (current.length > TRACKING_MAX_PAGE_HISTORY) {
    return current.slice(current.length - TRACKING_MAX_PAGE_HISTORY);
  }

  return current;
}

export function buildTrackingState(input: TrackingStateInput): TrackingState {
  const now = new Date().toISOString();

  return {
    tracking_session_id: getOrCreateTrackingSessionId(input.tracking_session_id),
    attribution: input.attribution ?? {},
    landing_page_url: input.landing_page_url ?? null,
    landing_page_path: input.landing_page_path ?? null,
    referrer: input.referrer ?? null,
    page_url: input.page_url,
    page_path: input.page_path,
    page_history: input.page_history ?? [],
    updated_at: now,
  };
}
