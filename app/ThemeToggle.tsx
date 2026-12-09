"use client";

import { useSyncExternalStore } from "react";
import { THEME_DARK, THEME_LIGHT, THEME_NAME, THEME_SYSTEM } from "@/lib/shell/wording";
import { chooseTheme, getThemeServerSnapshot, getThemeSnapshot, subscribeTheme, type ThemeChoice } from "./theme";

// ST-8: the three buttons in the top bar. The choice and its keeping are app/theme.ts.
// ST-8b: on a narrow screen (app/globals.css) one control instead: a half-filled circle over the browser's own choice list.
const CHOICES: [ThemeChoice, string][] = [
  ["light", THEME_LIGHT],
  ["dark", THEME_DARK],
  ["system", THEME_SYSTEM],
];

export default function ThemeToggle() {
  const chosen = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  return (
    <>
      <div role="group" className="segmented">
        {CHOICES.map(([value, word]) => (
          <button key={value} type="button" aria-pressed={chosen === value} data-qa-skip={chosen === value ? "already the chosen one, and marked so" : undefined} onClick={() => chooseTheme(value)}>
            {word}
          </button>
        ))}
      </div>
      <div className="theme-compact">
        <svg aria-hidden={true} focusable="false" viewBox="0 0 24 24" width="22" height="22">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
        </svg>
        <select data-qa-skip="the browser's own choice list, which opens outside the page" aria-label={THEME_NAME} value={chosen} onChange={(e) => chooseTheme(e.target.value as ThemeChoice)}>
          {CHOICES.map(([value, word]) => (
            <option key={value} value={value}>
              {word}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
