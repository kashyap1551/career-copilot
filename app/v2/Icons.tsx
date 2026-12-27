// CR-65: the outline icons of version 2 (docs/design/README.md: inline, 1.7px stroke, currentColor; no icon library). Drawings only, hidden from screen readers: a word always stands beside them.

const PATHS = {
  met: "M5 12.5l4.5 4.5L19 7.5",
  partly: "M12 4.5 21 19.5H3z M12 10.5v4 M12 17.2v.1",
  missing: "M6.5 6.5l11 11 M17.5 6.5l-11 11",
  unsure: "M9.2 9a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1.1-1.4 2.1v.5 M12 17.6v.1",
  plus: "M12 5v14 M5 12h14",
  fit: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z M8.3 12.4l2.6 2.6 4.8-5.2",
  privacy: "M12 3.5 19 6v5.5c0 4.4-2.8 7.3-7 9-4.2-1.7-7-4.6-7-9V6z",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  file: "M7 3.5h7l4 4v13H7z M14 3.5v4h4 M10 12.5h5 M10 16h5", // CR-133: the CV file check
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg aria-hidden={true} focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}
