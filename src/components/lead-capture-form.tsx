"use client";

import { useState, useTransition, type FormEvent } from "react";
import {
  buildTrackingState,
  captureAttributionParams,
  getTrackingStateFromStorage,
  setTrackingState,
} from "@/lib/tracking/state";
import { trackLeadFormSubmitSuccess } from "@/lib/tracking/success";
import type { LeadSubmissionResponse } from "@/types/lead";
import type { TrackingState } from "@/types/tracking";

interface FormState {
  name: string;
  phone: string;
  email: string;
  message: string;
  form_name: string;
  enquiry_category: string;
  selected_service: string;
  selected_product_ids: string;
  selected_product_names: string;
}

const INITIAL_FORM_STATE: FormState = {
  name: "",
  phone: "",
  email: "",
  message: "",
  form_name: "Homepage enquiry",
  enquiry_category: "General enquiry",
  selected_service: "Consultation",
  selected_product_ids: "",
  selected_product_names: "",
};

function buildPayload(form: FormState, tracking: TrackingState | null) {
  const currentUrl = typeof window !== "undefined" ? window.location.href : "";
  const currentPath = typeof window !== "undefined" ? window.location.pathname : "/";
  const attribution = tracking?.attribution ?? {};

  return {
    ...form,
    selected_product_ids: form.selected_product_ids
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    selected_product_names: form.selected_product_names
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    tracking_session_id: tracking?.tracking_session_id ?? "",
    landing_page_url: tracking?.landing_page_url ?? currentUrl,
    landing_page_path: tracking?.landing_page_path ?? currentPath,
    page_url: tracking?.page_url ?? currentUrl,
    page_path: tracking?.page_path ?? currentPath,
    page_history: tracking?.page_history ?? [],
    referrer:
      tracking?.referrer ??
      (typeof document !== "undefined" ? document.referrer || null : null),
    utm_source: attribution.utm_source ?? null,
    utm_medium: attribution.utm_medium ?? null,
    utm_campaign: attribution.utm_campaign ?? null,
    utm_content: attribution.utm_content ?? null,
    utm_term: attribution.utm_term ?? null,
    gclid: attribution.gclid ?? null,
    fbclid: attribution.fbclid ?? null,
    msclkid: attribution.msclkid ?? null,
    ttclid: attribution.ttclid ?? null,
    click_id: attribution.click_id ?? null,
  };
}

export function LeadCaptureForm() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM_STATE);
  const [tracking, setTracking] = useState<TrackingState | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }

    return getTrackingStateFromStorage();
  });
  const [status, setStatus] = useState<string>("Fill in the form to trigger the lead flow.");
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("Submitting lead...");

    const currentUrl = new URL(window.location.href);
    const submissionTracking =
      tracking ??
      buildTrackingState({
        page_url: currentUrl.toString(),
        page_path: currentUrl.pathname,
        referrer: document.referrer || null,
        landing_page_url: currentUrl.toString(),
        landing_page_path: currentUrl.pathname,
        attribution: captureAttributionParams(currentUrl),
        page_history: [],
      });

    if (!tracking) {
      setTracking(submissionTracking);
      setTrackingState(submissionTracking);
    }

    const payload = buildPayload(form, submissionTracking);

    let result: LeadSubmissionResponse;
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      result = (await response.json()) as LeadSubmissionResponse;
    } catch {
      setStatus("Submission failed. Please try again.");
      return;
    }

    if (!result.leadSaved) {
      setStatus(result.errors.join(" ") || "Submission failed.");
      return;
    }

    const warnings = result.warnings.length > 0 ? ` Warnings: ${result.warnings.join(" ")}` : "";
    setStatus(`Lead saved successfully.${warnings}`);

    const leadFormSuccessTracked = result.leadId
      ? trackLeadFormSubmitSuccess(result.leadId, {
          ga4_event_name: "generate_lead",
          form_name: form.form_name,
          utm_source: submissionTracking.attribution.utm_source ?? null,
          utm_medium: submissionTracking.attribution.utm_medium ?? null,
          utm_campaign: submissionTracking.attribution.utm_campaign ?? null,
          utm_content: submissionTracking.attribution.utm_content ?? null,
          utm_term: submissionTracking.attribution.utm_term ?? null,
          gclid: submissionTracking.attribution.gclid ?? null,
          fbclid: submissionTracking.attribution.fbclid ?? null,
          msclkid: submissionTracking.attribution.msclkid ?? null,
          ttclid: submissionTracking.attribution.ttclid ?? null,
          click_id: submissionTracking.attribution.click_id ?? null,
          tracking_session_id: submissionTracking.tracking_session_id,
          landing_page_path: submissionTracking.landing_page_path,
          page_path: submissionTracking.page_path,
        })
      : false;

    if (!leadFormSuccessTracked) {
      setStatus(`Lead saved successfully.${warnings}`);
    }

    if (result.whatsappRedirectReady && result.whatsappUrl) {
      window.location.assign(result.whatsappUrl);
      return;
    }

    setStatus(`Lead saved, but WhatsApp redirect was not ready.${warnings}`);
  }

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    startTransition(() => {
      setForm((current) => ({ ...current, [key]: value }));
    });
  }

  return (
    <form
      className="grid gap-4 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm"
      onSubmit={handleSubmit}
    >
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="name">
          Name
        </label>
        <input
          id="name"
          className="rounded-xl border px-3 py-2"
          value={form.name}
          onChange={(event) => updateField("name", event.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="phone">
          Phone
        </label>
        <input
          id="phone"
          className="rounded-xl border px-3 py-2"
          value={form.phone}
          onChange={(event) => updateField("phone", event.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          className="rounded-xl border px-3 py-2"
          value={form.email}
          onChange={(event) => updateField("email", event.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="message">
          Message
        </label>
        <textarea
          id="message"
          className="rounded-xl border px-3 py-2"
          rows={4}
          value={form.message}
          onChange={(event) => updateField("message", event.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="enquiry_category">
          Enquiry category
        </label>
        <input
          id="enquiry_category"
          className="rounded-xl border px-3 py-2"
          value={form.enquiry_category}
          onChange={(event) => updateField("enquiry_category", event.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="selected_service">
          Selected service
        </label>
        <input
          id="selected_service"
          className="rounded-xl border px-3 py-2"
          value={form.selected_service}
          onChange={(event) => updateField("selected_service", event.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="selected_product_names">
          Selected product names
        </label>
        <input
          id="selected_product_names"
          className="rounded-xl border px-3 py-2"
          value={form.selected_product_names}
          onChange={(event) => updateField("selected_product_names", event.target.value)}
          placeholder="Comma-separated"
        />
      </div>
      <div className="grid gap-2">
        <label className="text-sm font-medium" htmlFor="selected_product_ids">
          Selected product IDs
        </label>
        <input
          id="selected_product_ids"
          className="rounded-xl border px-3 py-2"
          value={form.selected_product_ids}
          onChange={(event) => updateField("selected_product_ids", event.target.value)}
          placeholder="Comma-separated"
        />
      </div>
      <button
        className="rounded-full bg-black px-5 py-3 text-white"
        type="submit"
        disabled={isPending}
      >
        {isPending ? "Submitting..." : "Send and open WhatsApp"}
      </button>
      <p className="text-sm text-zinc-600">{status}</p>
    </form>
  );
}
