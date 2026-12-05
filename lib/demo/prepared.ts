import { z } from "zod";

// CR-22 (docs/PLAN-8.3.md, amendment of 2026-12-05): the shape of lib/demo/preparedBullets.json, the CV bullets of the demo. The file is written only by
// `npm run demo:bullets` (scripts/demoBulletsMain.ts), which the owner types: the AI writes once, on the invented CV and ads, and only bullets that passed
// the checks are kept. It holds no CV line and no ad: a bullet names its pair by the requirement's words and the CV line number, and the demo shows it only
// when that pair is one the page would build, and the checks still accept it (app/demo/preparedBullets.ts).

const preparedBulletSchema = z.strictObject({
  requirement: z.string().min(1),
  line: z.number().int().positive(),
  text: z.string().min(1),
});

const preparedAdSchema = z.strictObject({
  title: z.string().min(1), // the invented ad, by its title and company
  company: z.string().min(1),
  requestHash: z.string().regex(/^[0-9a-f]{10}$/), // the request the bullets were written with
  model: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bullets: z.array(preparedBulletSchema), // empty when the call gave nothing the checks accept
});

export const preparedFileSchema = z.strictObject({ ads: z.array(preparedAdSchema) });

export type PreparedBullet = z.infer<typeof preparedBulletSchema>;
export type PreparedAd = z.infer<typeof preparedAdSchema>;
export type PreparedFile = z.infer<typeof preparedFileSchema>;

export const sameAd = (a: { title: string; company: string | null }, b: { title: string; company: string | null }) => a.title === b.title && a.company === b.company;

// Null for anything that is not the shape: the demo then draws no bullets block, never an error page.
export function parsePrepared(raw: unknown): PreparedFile | null {
  const parsed = preparedFileSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
