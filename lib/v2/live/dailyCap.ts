// CR-54 part C: the daily cap of checks. Counted in the memory of the server process, by UTC day. HONEST LIMIT: on Vercel each running instance has its own count, and a new instance starts at 0, so
// this is a brake, not a meter; the OpenRouter key's own spending limit is the hard stop. A check counts when it starts (a failed one may have cost money too).
export class DailyCap {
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

export const dailyCap = new DailyCap();
