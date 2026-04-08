import {
  createLeadFailureResponse,
  submitLead,
  toLeadSubmissionResponse,
} from "@/lib/backend/lead-submission";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readSubmissionBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";

  if (
    contentType.includes("multipart/form-data") ||
    contentType.includes("application/x-www-form-urlencoded")
  ) {
    const formData = await request.formData();
    const body: Record<string, unknown> = {};

    for (const [key, value] of formData.entries()) {
      const entry = value instanceof File ? value.name : value;

      if (key in body) {
        const currentValue = body[key];
        body[key] = Array.isArray(currentValue) ? [...currentValue, entry] : [currentValue, entry];
        continue;
      }

      body[key] = entry;
    }

    return body;
  }

  try {
    return await request.json();
  } catch {
    throw new Error("Request body must be valid JSON");
  }
}

export async function POST(request: Request) {
  try {
    const payload = await readSubmissionBody(request);
    const result = await submitLead(
      isPlainObject(payload)
        ? {
            ...payload,
            user_agent: request.headers.get("user-agent"),
          }
        : payload,
    );

    const response = toLeadSubmissionResponse(result);
    const { outcome } = result;
    const status =
      outcome === "validation_error" ? 400 : outcome === "database_error" && !response.leadSaved ? 502 : 200;

    return Response.json(response, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected lead submission error";
    const failure = createLeadFailureResponse([message]);
    return Response.json(toLeadSubmissionResponse(failure), { status: 500 });
  }
}
