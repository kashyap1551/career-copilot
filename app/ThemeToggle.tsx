"use client";

import { useSyncExternalStore } from "react";
import { THEME_DARK, THEME_LIGHT, THEME_SYSTEM } from "@/lib/shell/wording";
import { chooseTheme, getThemeServerSnapshot, getThemeSnapshot, subscribeTheme, type ThemeChoice } from "./theme";

// ST-8: the three buttons in the top bar. The choice and its keeping are app/theme.ts.
const CHOICES: [ThemeChoice, string][] = [
  ["light", THEME_LIGHT],
  ["dark", THEME_DARK],
  ["system", THEME_SYSTEM],
];

export default function ThemeToggle() {
  const chosen = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  return (
    <div role="group" className="segmented">
      {CHOICES.map(([value, word]) => (
        <button key={value} type="button" aria-pressed={chosen === value} onClick={() => chooseTheme(value)}>
          {word}
        </button>
      ))}
    </div>
  );
}
