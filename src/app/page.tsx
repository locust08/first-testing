import { LeadCaptureForm } from "@/components/lead-capture-form";

export default function Home() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#f8fafc,white_45%,#f4f4f5)] px-6 py-12 text-zinc-900">
      <div className="mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <section className="max-w-2xl space-y-6 pt-6">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500">
            Reusable lead flow template
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Capture a lead, confirm backend success, then continue to WhatsApp.
          </h1>
          <p className="max-w-xl text-lg leading-8 text-zinc-600">
            This starter keeps Supabase as the system of record and treats Sheets, email,
            analytics, and WhatsApp as secondary steps so template users can swap project
            details without rewriting the orchestration flow.
          </p>
          <div className="rounded-3xl border border-zinc-200 bg-white/80 p-5 text-sm leading-6 text-zinc-600 shadow-sm">
            Replace the placeholder values in the config and env files, then use this page
            as a quick smoke test for the full lead pipeline.
          </div>
        </section>
        <section>
          <LeadCaptureForm />
        </section>
      </div>
    </main>
  );
}
