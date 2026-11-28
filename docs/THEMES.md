# Themes — Downforce F1 Fantasy

Only **(a) Carbon Night** is built into the app. (b) and (c) are documented
here as variants for a future theme switcher — do not treat them as shipped.

## (a) Carbon Night — default (built)

The website's dark-first "carbon black, F1 red, podium gold" system,
rebuilt fresh for this app (see `src/index.css`).

- Background `#10121a`; panel gradient `#1e212e` → `#1a1d28`;
  foreground near-white `oklch(0.98 0 0)`.
- Primary / F1 red `#E10600` — also `oklch(0.573 0.239 28.5)` in the source
  tokens. Used for primary buttons, active tab, start lights.
- Podium gold accent `oklch(0.879 0.169 92)` (rendered ~`#e8b64c` in the
  app) — points, medals, kerb-strip centre, sprint accents.
- Fonts: **Archivo** (display/headings, italic, weight 800, uppercase),
  **Barlow** (body/UI), **Barlow Semi Condensed** (numbers, tabular).
  The app uses system fallbacks (Arial / Arial Narrow) — no font files
  were copied from the website; bundle the real fonts only with a proper
  licence / self-hosted files added later.
- Motifs: carbon-panel cards (translucent smoked-slate, 1px white ~9%
  border), kerb strip (2px red→gold→red gradient), start-lights motif
  (5 red lamps), tabular numerals for timers/points, team-colour left
  border on driver rows, 16px inputs (no iOS zoom), reduced-motion support.
- Icon language: the user-provided icon (black/carbon with red speed
  lines, letter D) — `public/icon.png` — is the launcher icon source
  and the in-app logo.

## (b) Light / Prism Light variant (documented, not built)

From the website's `.light` theme (WCAG AA per its comments):

- Background warm off-white `oklch(0.985 0.0025 85)`; foreground
  `oklch(0.095 0.028 280)`; card/popover `oklch(0.995 0.0015 85)`.
- Primary deeper red `oklch(0.38 0.26 28)` (~5.2:1 contrast); gold much
  darker `oklch(0.42 0.185 62)` (~5:1); border/input
  `oklch(0.83 0.006 280)`.
- Prism backdrop: fixed multi-layer gradients — crimson/orange/gold/
  purple aura over a warm slate-carbon base (dark) — in light mode the
  aura is kept but the base goes off-white.
- To build: add a `data-theme="light"` (or `.light`) override in
  `src/index.css` mapping the same semantic tokens, plus a theme toggle
  persisted in localStorage. Verify contrast (AA) before shipping.

## (c) Paddock Gold accent variant (documented, not built)

- Same Carbon Night base as (a), but gold becomes the primary accent:
  gold buttons/links/active states, red kept only for the kerb strip,
  start lights, and danger states.
- Intended as an optional "premium / end-of-season" accent, not a
  separate theme — implement as an accent-token swap, not a full theme.
