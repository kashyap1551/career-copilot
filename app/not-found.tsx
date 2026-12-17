// CR-123: a link back to the front page (app/BackLink.tsx): the page had none.
// CR-98: the page for an address that is not there, and for a page that is switched off. The words are the ones Next showed before; the page now has a main part
// that a screen reader can jump to, and it follows the Light/Dark choice like every other page.

import BackLink from "./BackLink";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
      <title>404: This page could not be found.</title>
      <h1 className="title">404</h1>
      <p>This page could not be found.</p>
      <div>
        <BackLink />
      </div>
    </main>
  );
}
