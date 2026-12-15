"use client";

// CR-87: "This is wrong": a note about an ad or a piece of advice, kept in this browser.

import { useState } from "react";
import type { MarketNote } from "@/lib/v2/market/saved";
import * as W from "@/lib/v2/market/wording";
import { focusIfLost } from "./focusIfLost";

export default function WrongNote({ about, notes, onSave }: { about: string; notes: MarketNote[]; onSave: (about: string, text: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const mine = notes.filter((n) => n.about === about);
  return (
    <div className="flex flex-col items-start gap-2">
      {mine.map((n) => (
        <p key={n.at + n.text} className="muted small">
          {W.MARKET_NOTE}: {n.text}
        </p>
      ))}
      {!open ? (
        <button
          type="button"
          ref={saved ? focusIfLost : undefined}
          className="link small py-2"
          onClick={() => {
            setOpen(true);
            setSaved(false);
          }}
        >
          {W.MARKET_WRONG}
        </button>
      ) : (
        <div className="flex w-full flex-col items-start gap-2">
          <label className="small flex w-full flex-col gap-1">
            {W.MARKET_WRONG_LABEL}
            <textarea ref={focusIfLost} value={text} maxLength={500} rows={3} className="w-full" onChange={(e) => setText(e.target.value)} />
          </label>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={text.trim() === ""}
            onClick={() => {
              if (!onSave(about, text)) return setFailed(true); // the words stay in the box
              setFailed(false);
              setText("");
              setOpen(false);
              setSaved(true);
            }}
          >
            {W.MARKET_WRONG_SAVE}
          </button>
        </div>
      )}
      {failed && (
        <p role="alert" className="callout callout-error">
          {W.MARKET_NOT_SAVED}
        </p>
      )}
      {saved && (
        <p role="status" className="muted small">
          {W.MARKET_WRONG_SAVED}
        </p>
      )}
    </div>
  );
}
