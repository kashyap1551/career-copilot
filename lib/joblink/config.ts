// CR-56 B6: the daily cap of link reads. LINK_READS_DAILY_CAP, default 100. COUNTED IN THE MEMORY of the server process, by UTC day. On Vercel each running instance has its own count and a new instance starts
// at 0, so this is a brake, not a meter (the same honest limit as the v2 check's cap, DECISIONS CR-55). A read counts when it starts to use the network; a link that is refused at once (a bad link, a refused
// site) counts nothing. Version 1 may not import the v2 code (tests/v2live/switch.test.ts SW4), so this small counter is its own.

export const LINK_READS_DEFAULT_CAP = 100;

export function linkReadsDailyCap(env: Record<string, string | undefined> = process.env): number {
  const raw = env.LINK_READS_DAILY_CAP?.trim();
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : LINK_READS_DEFAULT_CAP;
}

export class LinkCap {
  private day = "";
  private used = 0;
  constructor(private readonly now: () => number = Date.now) {}

  take(cap: number): { ok: boolean; used: number } {
    const today = new Date(this.now()).toISOString().slice(0, 10);
    if (today !== this.day) {
      this.day = today;
      this.used = 0;
    }
    if (this.used >= cap) return { ok: false, used: this.used };
    this.used += 1;
    return { ok: true, used: this.used };
  }
}

export const linkReadsCap = new LinkCap();

// CR-68: an ad read from a link that is longer than this is shortened (lib/joblink/trimAd.ts). The same number as the ad box's limit; this file may not import version 2's live code, so a test holds the two equal.
export const LINK_TEXT_LIMIT = 8_000;
