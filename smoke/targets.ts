// CR-76: where the smoke test looks. The live site is read only; the local build (only to compare words with) is started by playwright.live.config.ts.
export const LIVE_URL = process.env.LIVE_URL ?? "https://career-copilot-theta-seven.vercel.app";
// Not 3100 (the browser tests), 3102 (the browser tests with the switch on) or 3200 and 3300 (other projects on this computer).
export const LOCAL_PORT = Number(process.env.SMOKE_LOCAL_PORT ?? 3350);
export const LOCAL_URL = `http://127.0.0.1:${LOCAL_PORT}`;
