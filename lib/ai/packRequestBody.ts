import { writePack } from "./writePack";

// The JSON body that writePack really sends to Groq, captured WITHOUT any network call (the method of lib/ai/bulletsRequestBody.ts): the real function and
// the real Groq provider run, fetch is replaced for the moment by a fake that records the body and answers with an empty pack, and the key is a dummy.

const PROBE = "Fingerprint probe: this text is never sent anywhere.";
const PROBE_REQUEST = { title: PROBE, company: "", language: "en" as const, address: null, requirements: [{ id: 1, text: PROBE, importance: "must" as const, result: "met" as const, lines: [1] }], lines: [{ n: 1, text: PROBE }] };

export async function capturePackRequestBody(): Promise<Record<string, unknown>> {
  const realFetch = globalThis.fetch;
  const realKey = process.env.GROQ_API_KEY;
  const realModel = process.env.GROQ_MODEL;
  let sent: Record<string, unknown> | null = null;

  globalThis.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
    sent = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return new Response(
      JSON.stringify({
        id: "probe", object: "chat.completion", created: 1, model: "probe",
        choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify({ questions: [], gaps: [], ask: [], whyMe: [] }) }, finish_reason: "stop" }],
        usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;
  process.env.GROQ_API_KEY = "fingerprint-probe-not-a-key";
  if (!process.env.GROQ_MODEL) process.env.GROQ_MODEL = "probe-model";

  try {
    await writePack(PROBE_REQUEST);
  } finally {
    globalThis.fetch = realFetch;
    if (realKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = realKey;
    if (realModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = realModel;
  }
  if (sent === null) throw new Error("The request body could not be captured.");
  return sent;
}
