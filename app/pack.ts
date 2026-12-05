import { skills } from "@/fixtures/skills";
import { checkPack, packIsEmpty, type PackDrop } from "@/lib/engine/packCheck";
import type { PackBuild } from "@/lib/engine/packInput";
import { BULLETS_TIMEOUT_LINE, COULD_NOT_REACH_LINE, serverErrorLine } from "@/lib/saved/messages";
import { packResponseSchema } from "@/lib/schemas/pack";
import { PACK_CONTACT, PACK_FAILED } from "@/lib/shell/packWording";
import { postJson, type PostResult } from "./accessFetch";
import { sendIfAcknowledged, type TabStore } from "./consent";
import type { PackData } from "./packText";
import { fetchWithSignal } from "./timedFetch";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md): the click of the interview pack button, in plain functions the view only wires, in the shape of app/bullets.ts. No
// AI here and no store; the one network path is `postJson`. The tick comes first (the CV box's own): unticked, nothing below runs and nothing is sent. One
// click is one call, nothing is tried again, and every item of the answer is checked again here before it may be shown.

export const PACK_TIMEOUT_MS = 60_000;
type Ready = Extract<PackBuild, { kind: "ready" }>;

export type PackOutcome =
  | { kind: "shown"; data: PackData }
  | { kind: "none-passed"; dropped: PackDrop[] }
  | { kind: "failed"; line: string }
  | { kind: "access" } // postJson has opened the access code box
  | { kind: "tick" }; // the box was not ticked: nothing was sent

type Post = (body: unknown, signal: AbortSignal) => Promise<PostResult>;

export function makePackPost(opts: { fetch?: typeof fetch; store?: Parameters<typeof postJson>[2]["store"] } = {}): Post {
  return (body, signal) => postJson("/api/pack", body, { source: "pack", fetch: fetchWithSignal(signal, opts.fetch), store: opts.store });
}

const failed = (line: string): PackOutcome => ({ kind: "failed", line });

export async function askPack(input: Ready, deps: { post?: Post; timeoutMs?: number } = {}): Promise<PackOutcome> {
  const post = deps.post ?? makePackPost();
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<PackOutcome>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(failed(BULLETS_TIMEOUT_LINE));
    }, deps.timeoutMs ?? PACK_TIMEOUT_MS);
  });

  const work = (async (): Promise<PackOutcome> => {
    try {
      let sent: PostResult;
      try {
        sent = await post(input.request, controller.signal);
      } catch {
        return failed(controller.signal.aborted ? BULLETS_TIMEOUT_LINE : COULD_NOT_REACH_LINE);
      }
      if (sent.kind === "access") return { kind: "access" };
      const res = sent.res;
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message = typeof (data as { error?: unknown } | null)?.error === "string" ? (data as { error: string }).error : serverErrorLine(res.status);
        return failed(message);
      }
      const parsed = packResponseSchema.safeParse(data);
      if (!parsed.success) return failed(PACK_FAILED);
      const checked = checkPack(parsed.data.pack, input.request, skills);
      const dropped = [...parsed.data.dropped, ...checked.dropped];
      if (packIsEmpty(checked.pack)) return { kind: "none-passed", dropped };
      return { kind: "shown", data: { pack: checked.pack, dropped, request: input.request, leftOut: input.leftOut } };
    } catch {
      return failed(PACK_FAILED);
    }
  })();

  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// The click, gated by the tick. A CV line that still holds a contact detail: nothing is sent, and the sentence says what to do.
export async function askPackIfTicked(input: PackBuild, deps: { post?: Post; timeoutMs?: number; consentStore?: TabStore | null } = {}): Promise<PackOutcome> {
  const gated = await sendIfAcknowledged(async () => (input.kind === "ready" ? askPack(input, deps) : failed(input.kind === "contact" ? PACK_CONTACT : PACK_FAILED)), deps.consentStore);
  return gated.sent ? gated.value : { kind: "tick" };
}

// One call per press and none while one is waiting.
export function createPackRunner(ask: (input: PackBuild) => Promise<PackOutcome> = (input) => askPackIfTicked(input)) {
  let busy = false;
  return {
    press(input: PackBuild): Promise<PackOutcome> | null {
      if (busy) return null;
      busy = true;
      return (async () => {
        try {
          return await ask(input);
        } catch {
          return failed(PACK_FAILED);
        } finally {
          busy = false;
        }
      })();
    },
  };
}
