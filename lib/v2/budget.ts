// CR-44 part D: the token budget of the Day 0 run. At most TOTAL_CAP tokens in all and MODEL_CAP for each model. The run asks BEFORE every call whether the
// call, at its worst (input estimate plus the most it may write), would pass either cap, and stops if so. Pure code.

export const TOTAL_CAP = 320_000;
export const MODEL_CAP = 170_000;

export class Budget {
  private used = new Map<string, number>();
  constructor(
    private readonly total = TOTAL_CAP,
    private readonly perModel = MODEL_CAP,
  ) {}
  usedBy(model: string): number {
    return this.used.get(model) ?? 0;
  }
  usedTotal(): number {
    return [...this.used.values()].reduce((a, b) => a + b, 0);
  }
  // Would a call of at most `worst` tokens stay inside both caps?
  allows(model: string, worst: number): boolean {
    return this.usedBy(model) + worst <= this.perModel && this.usedTotal() + worst <= this.total;
  }
  add(model: string, tokens: number): void {
    this.used.set(model, this.usedBy(model) + tokens);
  }
}

// About 3 characters a token (careful for German), and 300 for the framing. The worst case adds the most the call may write.
export const estimateInput = (chars: number): number => Math.ceil(chars / 3) + 300;
