# Career Co-pilot's own look: "Ribbons"

Chosen by the owner on 2026-12-08. Each product now has its own design. Career Co-pilot keeps the first one made, and its mockups stay where CR-66 reads them:

- `docs/design/new-direction/career-copilot-site-v2.html`: the website
- `docs/design/new-direction/career-copilot-app-v2-light.html` and `-dark.html`: the app

Each has a `.png` beside it. The recipe is `docs/design/new-direction/DEPTH.md`. Read its table as Career's alone: the other products now each have their own look, in `docs/design/own-look/`.

## The idea

Calm and trustworthy, for one person checking one job. A dark teal band, with two light ribbons arching around the headline. Below it, a quiet, light app that shows its proof.

## In short

- **Website band:** ground `#040706`, a teal glow, two ribbons (one inline SVG) and a faint grid.
  - The navigation is a glass pill.
  - The headline is Inter 300, fading from white to light teal.
- **App:**
  - glass sidebar and top bar
  - the fit card in a teal gradient
  - layered cards that lift on hover
  - requirement rows with a status rail
- **Accent:** light `#0f766e`, dark `#5ccbbd`.

## Rules that do not change

- **Contrast:** text meets WCAG AA on every ground it can sit on.
- **Motion:** all motion stops under `prefers-reduced-motion`.
- **Numbers:** every number comes from code.
- **Glass:** at most two glass layers on screen at once.
