// CR-87: the one line that touches the browser's storage for the market view. Nothing here is sent anywhere.

import type { MarketData } from "@/lib/v2/market/saved";

export const MARKET_KEY = "career-copilot.market";
const box = () => window.localStorage;

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());
let wipes = 0; // raised by a delete: an answer asked for before it saves nothing

export function subscribeMarket(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener); // another tab changed it
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// the saved text, or null when there is none or the browser will not give it
export function marketSnapshot(): string | null {
  try {
    return box().getItem(MARKET_KEY);
  } catch {
    return null;
  }
}
export const marketServerSnapshot = (): undefined => undefined; // the server cannot know: the page draws once the browser has answered

export function saveMarket(data: MarketData): boolean {
  try {
    box().setItem(MARKET_KEY, JSON.stringify(data));
  } catch {
    return false;
  }
  tell();
  return true;
}

export function forgetMarket(): void {
  wipes += 1;
  try {
    box().removeItem(MARKET_KEY);
  } catch {
    // storage is blocked, so nothing could have been saved
  }
  tell();
}

export const marketWipes = () => wipes;
