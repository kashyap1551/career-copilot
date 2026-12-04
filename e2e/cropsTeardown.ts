import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

// ST-7b: after `npm run e2e:crops` the send folder holds exactly the four pictures the owner sends on.
export default function check() {
  const dir = join("e2e", "screenshots", "review-crops", "send");
  const found = existsSync(dir) ? readdirSync(dir).sort() : [];
  const wanted = ["desktop-confirm.png", "desktop-report.png", "desktop-top.png", "phone-all.png"];
  if (found.join() !== wanted.join()) throw new Error(`the send folder holds [${found.join(", ")}], not [${wanted.join(", ")}]`);
}
