// CR-132 (part 5), written before the changes to app/AccessBox.tsx and lib/accessFetch. Findings F8 and F31. A kept code needs no empty field and no "needs a code": only that it is kept
// and the way to forget it. A send that gets no answer at all must end.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccessBoxView } from "@/app/AccessBox";
import { postJson } from "@/app/accessFetch";
import { ACCESS_NOTE, CODE_KEPT_MESSAGE, FORGET_CODE_LABEL, NEED_CODE_MESSAGE, USE_CODE_LABEL } from "@/lib/ai/accessMessages";
import { words } from "../v2live/pageText";

const box = (kept: boolean, message: string | null) => createElement(AccessBoxView, { id: "access-code-check", kept, message, typed: "", onTyped: () => {}, onUse: () => {}, onForget: () => {} });

describe("CR-132 F8: the access-code box", () => {
  it("AB1: with a code kept: said so, a way to forget it, no field and no 'needs a code'", () => {
    const html = renderToStaticMarkup(box(true, CODE_KEPT_MESSAGE));
    const text = words(box(true, CODE_KEPT_MESSAGE));
    expect(text).toContain(CODE_KEPT_MESSAGE);
    expect(text).toContain(FORGET_CODE_LABEL);
    expect(html).not.toContain("<input");
    expect(text).not.toContain(USE_CODE_LABEL);
    expect(text).not.toContain("Needs an access code");
  });
  it("AB2: with a code kept and nothing to say, it still says it is kept", () => {
    expect(words(box(true, null))).toContain(CODE_KEPT_MESSAGE);
  });
  it("AB3: with no code: the field, the button and where to ask", () => {
    const html = renderToStaticMarkup(box(false, NEED_CODE_MESSAGE));
    expect(html).toContain("<input");
    expect(words(box(false, NEED_CODE_MESSAGE))).toContain(NEED_CODE_MESSAGE);
    expect(words(box(false, NEED_CODE_MESSAGE)).replace(/\s+/g, "")).toContain(ACCESS_NOTE.replace(/\s+/g, ""));
  });
});

describe("CR-132 F31: a send has an end", () => {
  it("FP1: the signal given is passed to fetch", async () => {
    const signal = AbortSignal.timeout(1000);
    let got: AbortSignal | null | undefined;
    await postJson("/api/v2/check", {}, { source: "check", store: null, signal, fetch: (async (_url: string, init?: RequestInit) => ((got = init?.signal), new Response("{}"))) as unknown as typeof fetch });
    expect(got).toBe(signal);
  });
});
