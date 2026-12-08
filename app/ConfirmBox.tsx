"use client";

import { useState } from "react";
import { skills } from "@/fixtures/skills";
import type { BuiltProfile, ConfirmState } from "@/lib/cv/profile";
import type { CvSkill } from "@/lib/engine/fromCv";
import { LANGUAGE_LEVELS, type LanguageLevel, type WorkMode } from "@/lib/engine/types";
import { keptLineText, UNLISTED_TAG } from "@/lib/cv/confirmWording";
import { HAND_NOTE, HAND_SHORT } from "@/lib/shell/launchWording";
import ShortNotice from "./ShortNotice";
import { useSwitchedOn } from "./SwitchedOn";
import { closeMatchLine } from "./reportText";

// Step 4.3: the confirm screen. Keep or remove each skill the AI found, add
// skills by hand, add skills you are learning, and set the constraints you want
// judged. Display and wiring only: the rules are in lib/cv/profile.ts and
// app/fitReport.ts (hand-worked tests). Nothing is stored.

const LANGUAGES: [string, string][] = [
  ["en", "English"], ["de", "German"], ["fr", "French"], ["es", "Spanish"], ["it", "Italian"],
  ["pt", "Portuguese"], ["nl", "Dutch"], ["pl", "Polish"], ["hi", "Hindi"], ["kn", "Kannada"],
];
const MODES: [WorkMode, string][] = [["onsite", "On-site"], ["hybrid", "Hybrid"], ["remote", "Remote"]];

const field = "min-w-0";
const button = "btn btn-secondary";

function SkillRow({ s, checked, onToggle }: { s: CvSkill; checked: boolean; onToggle: () => void }) {
  return (
    <li>
      <label className="tick-row flex items-start gap-3">
        <input type="checkbox" checked={checked} onChange={onToggle} className="mt-0.5" />
        <span className="min-w-0 flex-1">
          <span className="font-medium">{s.name}</span>{" "}
          <span className="muted small">
            (CV line {s.line}
            {s.listed ? "" : `; ${UNLISTED_TAG}`})
          </span>
          {s.closeMatch && (
            <>
              <br />
              <span className="muted small">
                {closeMatchLine(s.name, skills.find((k) => k.id === s.skillId)?.name ?? s.skillId)}
              </span>
            </>
          )}
          <br />
          <span className="quote small mt-1 block">&ldquo;{s.quote}&rdquo;</span>
        </span>
      </label>
    </li>
  );
}

export default function ConfirmBox({
  proposals,
  confirm,
  onChange,
  built,
}: {
  proposals: CvSkill[];
  confirm: ConfirmState;
  onChange: (c: ConfirmState) => void;
  built: BuiltProfile;
}) {
  const switchedOn = useSwitchedOn(); // CR-63: version 2 has no reading to send again, so only the short sentence is said
  const [handName, setHandName] = useState("");
  const [progName, setProgName] = useState("");
  const [progDate, setProgDate] = useState("");
  const [langCode, setLangCode] = useState("en");
  const [langLevel, setLangLevel] = useState<LanguageLevel>("B2");
  const set = (patch: Partial<ConfirmState>) => onChange({ ...confirm, ...patch });

  const toggle = (id: string) =>
    set({ keptIds: confirm.keptIds.includes(id) ? confirm.keptIds.filter((k) => k !== id) : [...confirm.keptIds, id] });
  const named = proposals.filter((p) => p.label === "named");
  const inferred = proposals.filter((p) => p.label === "inferred");

  return (
    <section className="card flex flex-col gap-6">
      <h2 className="section-title">Confirm your profile</h2>

      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">Skills found in your CV</h3>
        {named.length === 0 && <p className="muted small">No skill was named in your CV.</p>}
        <ul className="flex flex-col gap-2">
          {named.map((s) => (
            <SkillRow key={s.skillId} s={s} checked={confirm.keptIds.includes(s.skillId)} onToggle={() => toggle(s.skillId)} />
          ))}
        </ul>
        {inferred.length > 0 && (
          <>
            <h3 className="mt-2 font-semibold">From your wording, keep only if true</h3>
            <ul className="flex flex-col gap-2">
              {inferred.map((s) => (
                <SkillRow key={s.skillId} s={s} checked={confirm.keptIds.includes(s.skillId)} onToggle={() => toggle(s.skillId)} />
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="optional flex flex-col gap-2">
        <h3>Add a skill by hand</h3>
        <div className="notice muted small">
          {switchedOn ? <p>{HAND_SHORT}</p> : <ShortNotice short={HAND_SHORT} full={HAND_NOTE} />}
        </div>
        <div className="flex gap-2">
          <input aria-label="Skill name" value={handName} onChange={(e) => setHandName(e.target.value)} placeholder="Skill name" className={field} />
          <button className={button} disabled={handName.trim() === ""} onClick={() => { set({ added: [...confirm.added, handName.trim()] }); setHandName(""); }}>
            Add
          </button>
        </div>
        <ul className="small">
          {confirm.added.map((n, i) => (
            <li key={i}>
              {n} <span className="muted">(no CV line, does not count)</span>{" "}
              <button className="btn-quiet" onClick={() => set({ added: confirm.added.filter((_, j) => j !== i) })}>remove</button>
            </li>
          ))}
        </ul>
      </div>

      <div className="optional flex flex-col gap-2">
        <h3>Skills you are learning</h3>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Skill you are learning" value={progName} onChange={(e) => setProgName(e.target.value)} placeholder="Skill name" className={field} />
          <input aria-label="Expected date" type="date" value={progDate} onChange={(e) => setProgDate(e.target.value)} className={field} />
          <button className={button} disabled={progName.trim() === ""} onClick={() => { set({ inProgress: [...confirm.inProgress, { name: progName.trim(), date: progDate }] }); setProgName(""); setProgDate(""); }}>
            Add
          </button>
        </div>
        <ul className="small">
          {confirm.inProgress.map((p, i) => (
            <li key={i}>
              {p.name}, expected {p.date || "(no date yet)"}{" "}
              <button className="btn-quiet" onClick={() => set({ inProgress: confirm.inProgress.filter((_, j) => j !== i) })}>remove</button>
            </li>
          ))}
        </ul>
      </div>

      <div className="optional with-note flex flex-col gap-6">
        <h3>What the job should be judged against</h3>
        <p className="muted small">
          Set only what you want judged. Anything you leave empty stays &ldquo;not judged&rdquo; in the report.
        </p>

        <div className="optional flex flex-col gap-2">
          <span className="optional-title">Languages</span>
          <div className="flex flex-wrap gap-2">
            <select aria-label="Language" value={langCode} onChange={(e) => setLangCode(e.target.value)} className={field}>
              {LANGUAGES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
            <select aria-label="Level" value={langLevel} onChange={(e) => setLangLevel(e.target.value as LanguageLevel)} className={field}>
              {LANGUAGE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <button className={button} onClick={() => set({ languages: [...confirm.languages, { code: langCode, level: langLevel }] })}>Add</button>
          </div>
          <ul>
            {confirm.languages.map((l, i) => (
              <li key={i}>
                {LANGUAGES.find(([c]) => c === l.code)?.[1] ?? l.code} {l.level}{" "}
                <button className="btn-quiet" onClick={() => set({ languages: confirm.languages.filter((_, j) => j !== i) })}>remove</button>
              </li>
            ))}
          </ul>
        </div>

        <label className="optional flex flex-col gap-2">
          <span className="optional-title">Cities you can work in (separate with commas)</span>
          <input value={confirm.cities} onChange={(e) => set({ cities: e.target.value })} placeholder="Berlin, Manchester" className={field} />
        </label>

        <div className="optional">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="optional-title mb-2">Work modes you accept</legend>
          {MODES.map(([m, n]) => (
            <label key={m} className="tick-row flex items-center gap-2">
              <input
                type="checkbox"
                checked={confirm.workModes.includes(m)}
                onChange={() => set({ workModes: confirm.workModes.includes(m) ? confirm.workModes.filter((x) => x !== m) : [...confirm.workModes, m] })}
              />
              {n}
            </label>
          ))}
        </fieldset>
        </div>

        <div className="optional flex flex-wrap gap-4">
          <label className="flex flex-col gap-2">
            <span className="optional-title">Years of experience (total)</span>
            <input value={confirm.years} onChange={(e) => set({ years: e.target.value })} inputMode="numeric" placeholder="e.g. 3" className={`${field} w-32`} />
          </label>
          <label className="flex flex-col gap-2">
            <span className="optional-title">Available from</span>
            <input type="date" value={confirm.availableFrom} onChange={(e) => set({ availableFrom: e.target.value })} className={field} />
          </label>
        </div>
      </div>

      {built.problems.length > 0 && (
        <ul role="alert" className="callout callout-error list-disc pl-8">
          {built.problems.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      )}
      {built.notes.length > 0 && (
        <ul className="muted small list-disc pl-5">
          {built.notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      )}
      {built.unmatchable.length > 0 && (
        <div className="callout">
          <p className="font-semibold">Not in our skill list yet:</p>
          <ul className="muted list-disc pl-5">
            {built.unmatchable.map((u, i) => (
              <li key={i}>
                {u.where === "cv" && built.unlistedKept?.some((k) => k.name === u.name) ? (
                  <>
                    {u.name}: {keptLineText(built.unlistedKept.find((k) => k.name === u.name)?.evidence.line ?? 0)}
                  </>
                ) : (
                  <>
                    {u.name}: not in our skill list yet, so it can&apos;t be matched with your CV (
                    {u.where === "cv" ? "from your CV" : u.where === "hand" ? "added by hand" : "in progress"})
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
