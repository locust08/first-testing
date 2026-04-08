import {
  DEFAULT_GA4_ACCOUNT_ID,
  TRACKING_GTM_NOSCRIPT_SRC,
  TRACKING_GTM_SRC,
  TRACKING_PROJECT_NAME,
} from "@/lib/tracking/constants";
import type {
  TrackingEventPayload,
  TrackingSuccessEventPayload,
  TrackingWindow,
} from "@/types/tracking";

function getWindow(): TrackingWindow | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window as TrackingWindow;
}

export function getConfiguredGtmContainerId(): string | null {
  const configuredId = process.env.NEXT_PUBLIC_GTM_ID?.trim();
  return configuredId ? configuredId : null;
}

export function getGa4AccountId(): string {
  return DEFAULT_GA4_ACCOUNT_ID;
}

export function buildGtmBootstrapScript(containerId: string): string {
  const ga4AccountId = getGa4AccountId();

  return `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start': new Date().getTime(),event:'gtm.js','project_name':'${TRACKING_PROJECT_NAME}','ga4_account_id':'${ga4AccountId}'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='${TRACKING_GTM_SRC}?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${containerId}');`;
}

export function buildGtmNoScriptUrl(containerId: string): string {
  return `${TRACKING_GTM_NOSCRIPT_SRC}?id=${containerId}`;
}

export function pushDataLayerEvent(payload: TrackingEventPayload): void {
  const win = getWindow();
  if (!win) {
    return;
  }

  win.dataLayer = win.dataLayer ?? [];
  win.dataLayer.push(payload);
}

export function pushPageViewEvent(payload: {
  page_url: string;
  page_path: string;
  referrer: string | null;
  tracking_session_id: string;
}): void {
  pushDataLayerEvent({
    event: "page_view",
    ...payload,
  });
}

export function pushSuccessEvent(payload: TrackingSuccessEventPayload): void {
  pushDataLayerEvent(payload);
}
