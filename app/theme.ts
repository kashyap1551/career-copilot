// ST-8: the Light / Dark / System choice. Plain functions, tested without a browser (tests/theme.test.ts), in the style of app/consent.ts: the store
// and the page's root element are passed in.
//
//  - Only "light" and "dark" are kept, in the browser's own storage, until "System" is chosen or "Yes, delete everything" is pressed. Nothing is sent.
//    The privacy page says so (CLAIM_C18).
//  - Every access is inside try/catch. If the storage is unavailable, the choice is kept in the page's memory until reload.
//  - With "system" the page has no data-theme and the colours follow the system (app/globals.css).

export type ThemeChoice = "light" | "dark" | "system";
export type ThemeStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type ThemeRoot = Pick<Element, "setAttribute" | "removeAttribute">;

const STORAGE_KEY = "career-copilot.theme";
const ATTRIBUTE = "data-theme";
let unsaved: ThemeChoice | null = null; // a choice the storage could not take

function pageStore(): ThemeStore | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // reading the global itself can throw when storage is blocked
  }
}

const pageRoot = (): ThemeRoot | null => (typeof document === "undefined" ? null : document.documentElement);

export function readTheme(store: ThemeStore | null = pageStore()): ThemeChoice {
  if (unsaved) return unsaved;
  try {
    const kept = store?.getItem(STORAGE_KEY);
    return kept === "light" || kept === "dark" ? kept : "system";
  } catch {
    return "system";
  }
}

function applyTheme(choice: ThemeChoice, root: ThemeRoot | null): void {
  if (!root) return;
  if (choice === "system") root.removeAttribute(ATTRIBUTE);
  else root.setAttribute(ATTRIBUTE, choice);
}

export function chooseTheme(choice: ThemeChoice, store: ThemeStore | null = pageStore(), root: ThemeRoot | null = pageRoot()): void {
  try {
    if (!store) throw new Error("no storage");
    if (choice === "system") store.removeItem(STORAGE_KEY);
    else store.setItem(STORAGE_KEY, choice);
    unsaved = null;
  } catch {
    unsaved = choice === "system" ? null : choice;
  }
  applyTheme(choice, root);
  for (const l of listeners) l();
}

export function forgetTheme(store: ThemeStore | null = pageStore(), root: ThemeRoot | null = pageRoot()): void {
  chooseTheme("system", store, root);
}

// ---- for the buttons (read without an effect: React's external-store hook) ------------------------------------------------------------------------

const listeners = new Set<() => void>();
export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
export const getThemeSnapshot = (): ThemeChoice => readTheme();
// The server cannot know the choice: it draws "System", and the kept choice is shown right after.
export const getThemeServerSnapshot = (): ThemeChoice => "system";

// A kept choice is applied as soon as this code arrives in the browser. (The privacy tests allow no inline script, so a person whose choice differs
// from the system can see the system's colours for a moment after a reload.)
applyTheme(readTheme(), pageRoot());
