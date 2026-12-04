import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { chooseTheme, forgetTheme, getThemeServerSnapshot, getThemeSnapshot, readTheme, subscribeTheme, type ThemeStore } from "@/app/theme";

// ST-8: the Light / Dark / System choice (app/theme.ts). Written BEFORE the module exists. The store and the page's root element are passed in.
//
// HAND-WORKED EXPECTATIONS (the key is "career-copilot.theme"; "system" is never written, it removes the key):
//  T1  an empty store reads "system". The server snapshot is "system".
//  T2  a store holding "dark" reads "dark", "light" reads "light", any other value ("purple") reads "system".
//  T3  choose "dark": the store holds exactly that one key with "dark"; the root has data-theme="dark"; it reads "dark".
//  T4  then choose "system": the store holds 0 keys; the root has no data-theme; it reads "system".
//  T5  after choosing "light", forgetTheme: 0 keys, no data-theme, "system".
//  T6  a store where every call throws: choosing "dark" does not throw, the root is dark and it reads "dark" (kept in memory);
//      forgetTheme does not throw and it reads "system" with no data-theme.
//  T7  a store that cannot be written (setItem throws, getItem gives null): after choosing "dark" it still reads "dark".
//  T8  a listener is called once for a choice and once for forgetTheme, and not after it unsubscribes.
//  T9  with no argument, as the page calls them, the functions use the browser's own store.
//  T10 (source) in app/SavedControls.tsx, forgetTheme( is called exactly once, inside onDeleteAll, before its first await.
// COUNTS: this file has 9 tests (T3 and T4 are one).

function fakeStore(initial: Record<string, string> = {}) {
  const m = new Map(Object.entries(initial));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}
function fakeRoot() {
  const attrs = new Map<string, string>();
  return { attrs, setAttribute: (k: string, v: string) => void attrs.set(k, v), removeAttribute: (k: string) => void attrs.delete(k) };
}
const boom = () => {
  throw new Error("blocked");
};
const blocked: ThemeStore = { getItem: boom, setItem: boom, removeItem: boom };

afterEach(() => {
  forgetTheme(fakeStore(), fakeRoot()); // nothing kept in memory leaks into the next test
  vi.unstubAllGlobals();
});

describe("ST-8: the theme choice", () => {
  it("T1: nothing chosen is system", () => {
    expect(readTheme(fakeStore())).toBe("system");
    expect(getThemeServerSnapshot()).toBe("system");
  });
  it("T2: only light and dark are read", () => {
    expect(readTheme(fakeStore({ "career-copilot.theme": "dark" }))).toBe("dark");
    expect(readTheme(fakeStore({ "career-copilot.theme": "light" }))).toBe("light");
    expect(readTheme(fakeStore({ "career-copilot.theme": "purple" }))).toBe("system");
  });
  it("T3 and T4: dark is written and applied; system removes both", () => {
    const store = fakeStore();
    const root = fakeRoot();
    chooseTheme("dark", store, root);
    expect([...store.m]).toEqual([["career-copilot.theme", "dark"]]);
    expect([...root.attrs]).toEqual([["data-theme", "dark"]]);
    expect(readTheme(store)).toBe("dark");
    chooseTheme("system", store, root);
    expect(store.m.size).toBe(0);
    expect(root.attrs.size).toBe(0);
    expect(readTheme(store)).toBe("system");
  });
  it("T5: forgetTheme removes the choice", () => {
    const store = fakeStore();
    const root = fakeRoot();
    chooseTheme("light", store, root);
    expect(store.m.size).toBe(1);
    forgetTheme(store, root);
    expect(store.m.size).toBe(0);
    expect(root.attrs.size).toBe(0);
    expect(readTheme(store)).toBe("system");
  });
  it("T6: a blocked store never throws; the choice is kept in memory", () => {
    const root = fakeRoot();
    expect(() => chooseTheme("dark", blocked, root)).not.toThrow();
    expect(root.attrs.get("data-theme")).toBe("dark");
    expect(readTheme(blocked)).toBe("dark");
    expect(() => forgetTheme(blocked, root)).not.toThrow();
    expect(readTheme(blocked)).toBe("system");
    expect(root.attrs.size).toBe(0);
  });
  it("T7: a store that cannot be written still shows the choice", () => {
    const readOnly: ThemeStore = { getItem: () => null, setItem: boom, removeItem: () => {} };
    chooseTheme("dark", readOnly, fakeRoot());
    expect(readTheme(readOnly)).toBe("dark");
  });
  it("T8: listeners hear a choice and a forget", () => {
    const heard = vi.fn();
    const stop = subscribeTheme(heard);
    chooseTheme("dark", fakeStore(), fakeRoot());
    expect(heard).toHaveBeenCalledTimes(1);
    forgetTheme(fakeStore(), fakeRoot());
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
    chooseTheme("light", fakeStore(), fakeRoot());
    expect(heard).toHaveBeenCalledTimes(2);
  });
  it("T9: with no argument the browser's own store is used", () => {
    const store = fakeStore();
    const root = fakeRoot();
    vi.stubGlobal("window", { localStorage: store });
    vi.stubGlobal("document", { documentElement: root });
    chooseTheme("dark");
    expect(store.m.get("career-copilot.theme")).toBe("dark");
    expect(root.attrs.get("data-theme")).toBe("dark");
    expect(getThemeSnapshot()).toBe("dark");
    forgetTheme();
    expect(store.m.size).toBe(0);
    expect(getThemeSnapshot()).toBe("system");
  });
  it("T10: 'Yes, delete everything' forgets the theme too, before anything is awaited", () => {
    const src = readFileSync("app/SavedControls.tsx", "utf8");
    const start = src.indexOf("async function onDeleteAll()");
    const body = src.slice(start, src.indexOf("\n  }\n", start));
    expect(src.split("forgetTheme(").length - 1).toBe(1);
    expect(body.indexOf("forgetTheme(")).toBeGreaterThan(-1);
    expect(body.indexOf("forgetTheme(")).toBeLessThan(body.indexOf("await"));
  });
});
