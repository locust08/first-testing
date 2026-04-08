import {
  pushSuccessEvent,
  pushDataLayerEvent,
} from "@/lib/tracking/gtm";
import { TRACKING_SUCCESS_EVENT_PREFIX } from "@/lib/tracking/constants";
import { getCookieValue, getTrackingStateFromStorage, setCookieValue } from "@/lib/tracking/state";
import type {
  TrackingEventPayload,
  TrackingLeadFormSubmitSuccessPayload,
  TrackingSuccessEventPayload,
} from "@/types/tracking";

function getStorageKey(successEventId: string): string {
  return `${TRACKING_SUCCESS_EVENT_PREFIX}${successEventId}`;
}

export function hasSuccessEventFired(successEventId: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const storageKey = getStorageKey(successEventId);
  return (
    window.sessionStorage.getItem(storageKey) === "1" ||
    getCookieValue(storageKey) === "1"
  );
}

export function markSuccessEventFired(successEventId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  const storageKey = getStorageKey(successEventId);
  window.sessionStorage.setItem(storageKey, "1");
  setCookieValue(storageKey, "1");
}

export function shouldTrackSuccessEvent(successEventId: string): boolean {
  return !hasSuccessEventFired(successEventId);
}

export function trackSuccessEvent(
  successEventId: string,
  details: Omit<TrackingSuccessEventPayload, "event" | "success_event_id"> = {},
): boolean {
  if (!shouldTrackSuccessEvent(successEventId)) {
    return false;
  }

  const currentState = getTrackingStateFromStorage();
  const payload: TrackingSuccessEventPayload & TrackingEventPayload = {
    event: "success",
    success_event_id: successEventId,
    ...currentState,
    ...details,
  };

  markSuccessEventFired(successEventId);
  pushSuccessEvent(payload);

  return true;
}

export function trackLeadFormSubmitSuccess(
  leadId: string,
  payload: Omit<TrackingLeadFormSubmitSuccessPayload, "event" | "lead_id">,
): boolean {
  if (!shouldTrackSuccessEvent(leadId)) {
    return false;
  }

  pushDataLayerEvent({
    event: "lead_form_submit_success",
    lead_id: leadId,
    ...payload,
  });

  markSuccessEventFired(leadId);
  return true;
}
