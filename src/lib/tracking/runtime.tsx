"use client";

import { useEffect, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { TRACKING_PROJECT_NAME } from "@/lib/tracking/constants";
import {
  appendPageHistory,
  buildTrackingState,
  captureAttributionParams,
  getTrackingStateFromStorage,
  mergeAttributionParams,
  setTrackingState,
} from "@/lib/tracking/state";
import { pushPageViewEvent } from "@/lib/tracking/gtm";
import type { TrackingState } from "@/types/tracking";

function getCurrentPageSnapshot(pathname: string, searchParams: URLSearchParams): URL {
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  return new URL(`${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`, origin);
}

function buildNextTrackingState(
  currentState: TrackingState | null,
  nextUrl: URL,
): TrackingState {
  const existingState = currentState ?? buildTrackingState({
    page_url: nextUrl.toString(),
    page_path: nextUrl.pathname,
    referrer: typeof document !== "undefined" ? document.referrer || null : null,
  });

  const nextAttribution = captureAttributionParams(nextUrl);
  const nextHistoryEntry = {
    page_url: nextUrl.toString(),
    page_path: nextUrl.pathname,
    recorded_at: new Date().toISOString(),
  };

  const mergedAttribution = mergeAttributionParams(existingState.attribution, nextAttribution);

  return {
    tracking_session_id: existingState.tracking_session_id,
    attribution: mergedAttribution,
    landing_page_url: existingState.landing_page_url ?? nextUrl.toString(),
    landing_page_path: existingState.landing_page_path ?? nextUrl.pathname,
    referrer: existingState.referrer ?? (typeof document !== "undefined" ? document.referrer || null : null),
    page_url: nextUrl.toString(),
    page_path: nextUrl.pathname,
    page_history: appendPageHistory(existingState.page_history, nextHistoryEntry),
    updated_at: new Date().toISOString(),
  };
}

export function TrackingRuntime(): null {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = useMemo(() => searchParams.toString(), [searchParams]);

  useEffect(() => {
    const currentState = getTrackingStateFromStorage();
    const nextUrl = getCurrentPageSnapshot(pathname ?? "/", new URLSearchParams(queryString));
    const nextState = buildNextTrackingState(currentState, nextUrl);

    setTrackingState(nextState);
    pushPageViewEvent({
      page_url: nextState.page_url,
      page_path: nextState.page_path,
      referrer: nextState.referrer,
      tracking_session_id: nextState.tracking_session_id,
    });

    if (process.env.NODE_ENV !== "production") {
      console.debug("[tracking]", TRACKING_PROJECT_NAME, nextState);
    }
  }, [pathname, queryString]);

  return null;
}
