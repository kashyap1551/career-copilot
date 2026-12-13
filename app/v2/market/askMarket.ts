// CR-87: the one door through which the market view sends anything, with the access code like every other request (app/accessFetch.ts).

import { postJson } from "../../accessFetch";
import { MARKET_UNREACHED } from "@/lib/v2/market/wording";

export type Asked<T> = { ok: true; data: T } | { ok: false; message: string | null }; // null: the access code box says it

const PATH = { skills: "/api/v2/market/skills", gap: "/api/v2/market/gap", interview: "/api/v2/interview" }; // CR-90: interview prep goes through the same door

export async function askMarket<T>(what: keyof typeof PATH, body: object): Promise<Asked<T>> {
  try {
    const sent = await postJson(PATH[what], body, { source: "check" });
    if (sent.kind === "access") return { ok: false, message: null };
    const data = await sent.res.json().catch(() => null);
    if (!sent.res.ok) return { ok: false, message: typeof data?.error === "string" ? data.error : MARKET_UNREACHED };
    return Array.isArray(data?.items) ? { ok: true, data: data as T } : { ok: false, message: MARKET_UNREACHED };
  } catch {
    return { ok: false, message: MARKET_UNREACHED };
  }
}
