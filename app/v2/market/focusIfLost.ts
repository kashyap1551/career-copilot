// CR-88: a button that goes away takes the keyboard's place with it. Used as a `ref` on what appears in its place: it takes the focus only if nothing has it, so it never pulls a person away from
// something they moved to while waiting.
export function focusIfLost(el: HTMLElement | null): void {
  if (el && (!document.activeElement || document.activeElement === document.body)) el.focus();
}
