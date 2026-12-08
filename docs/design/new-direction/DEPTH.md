# The new direction: depth, glow and glass

Approved by the owner on 2026-12-08. These mockups (Career Co-pilot) show the direction for all four products. Each product uses its own accent from `product-family-tokens.css`. The words, names and numbers in the mockups are sample content.

- `career-copilot-site-v2.html` and `.png`: the website, dark, with the full effect.
- `career-copilot-app-v2-light.html` and `-dark.html` (and `.png`): the app, calmer, with depth.

Open the `.html` files in a browser to see the motion.

## The owner's choices (2026-12-08)

1. **Websites get the full effect. Apps stay calmer**: they get depth, but stay easy to read.
2. **Websites are dark. Apps follow the visitor's light or dark setting.**
3. The structure built in the previous look round stays: layout, tokens, real counts, the left-out items. This is a layer on top.

## Website recipe (dark)

- **Ground:** near-black, tinted toward the accent.
  - Career `#040706`, Pipefinch `#04060c`, Rival Radar `#0a0604`, Pinquote `#07050c`.
- **Light source:**
  - Radial glows in the accent, at about 30% opacity.
  - Two light ribbons that arch around the headline. Each is an SVG path with a gradient stroke (accent, a lighter accent, then a second hue fading to nothing), a blurred wide copy for the glow, and a thin bright core line.
  - A faint grid, masked so it shows only around the hero.
- **Glass:**
  - Fill `rgba(255,255,255,0.045)`.
  - 1px border `rgba(255,255,255,0.09)`.
  - A top inner highlight.
  - `backdrop-filter: blur(20px)`.
  - The navigation is a floating glass pill.
- **Type:**
  - The headline is Inter 300 at about 78/82 px, with letter-spacing -0.045em.
  - The headline's text fades from white to the light accent.
  - Body text is about 68% white.
- **Buttons:**
  - Primary: a pill filled with the light accent, with a soft glow.
  - Secondary: a translucent pill.
- **Product shot:**
  - The app (dark) sits in a glass frame, tilted `rotateX(8deg)`, with a glow beneath it.
  - Two floating glass cards show real kinds of content, such as a quoted line or a count.
- **Sections:**
  - Each fades into the next, with soft glows on alternating sides.
  - Cards have a thin gradient border and lift on hover.
- **Motion:**
  - One sequence on load: text rises and fades in, staggered 0, 120, 240 and 380 ms.
  - The ribbons flow and the glow drifts slowly, over 7 to 15 s.
  - **All motion stops under `prefers-reduced-motion`.**

## App recipe (light and dark)

- **Canvas:** a soft gradient, with one accent glow at the top right.
- **Sidebar and top bar:**
  - Glass panels (blur 18px), with radius 22 and 18 px.
  - A top inner highlight.
- **The hero card** (score or top number):
  - A gradient in the accent, from deep to accent to light.
  - A corner glow, a faint dotted pattern masked to one side, and a shadow in the accent's colour.
  - White text at 4.5 to 1 or better.
- **Cards:**
  - A two-layer shadow and a top inner highlight.
  - They lift 2 px on hover (transition 0.25 s).
- **List rows:**
  - Each row is its own rounded surface, with a 3 px status rail on the left.
  - A row moves slightly on hover.
- **Theme change:** background and text colours change over 0.3 s.

## Rules that do not change

- **Contrast:** text meets WCAG AA. Measure text on glass against the darkest *and* the lightest ground that can sit behind it.
- **Meaning:** a glow never carries meaning alone. Status keeps its word and icon.
- **Focus:** the focus ring stays visible on glass.
- **Numbers:** every number comes from code. Nothing is added to fill a mockup.
- **Performance:** at most two `backdrop-filter` layers on screen at once. The ribbons are one inline SVG, with no image files.
