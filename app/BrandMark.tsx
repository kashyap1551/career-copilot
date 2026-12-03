// ST-6b: the teal check-mark drawing before the product name. Shapes only, hidden from screen readers.
export default function BrandMark() {
  return (
    <svg aria-hidden={true} focusable="false" viewBox="0 0 32 32" width="36" height="36" className="shrink-0">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <path d="M9 16.5l5 5 9-11" fill="none" stroke="var(--on-accent)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
