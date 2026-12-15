// CR-87: the market view's own count of the day's requests, apart from the check's (lib/v2/live/dailyCap.ts: each running copy of the server has its own).

import { DailyCap } from "../live/dailyCap";

export const marketCap = new DailyCap();
