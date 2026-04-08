import { Suspense } from "react";
import Script from "next/script";
import {
  buildGtmBootstrapScript,
  buildGtmNoScriptUrl,
  getConfiguredGtmContainerId,
} from "@/lib/tracking/gtm";
import { TrackingRuntime } from "@/lib/tracking/runtime";

export function TrackingShell() {
  const gtmContainerId = getConfiguredGtmContainerId();

  return (
    <>
      {gtmContainerId ? (
        <Script id="gtm-bootstrap" strategy="afterInteractive">
          {buildGtmBootstrapScript(gtmContainerId)}
        </Script>
      ) : null}
      <Suspense fallback={null}>
        <TrackingRuntime />
      </Suspense>
      {gtmContainerId ? (
        <noscript>
          <iframe
            title="Google Tag Manager"
            src={buildGtmNoScriptUrl(gtmContainerId)}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
      ) : null}
    </>
  );
}
