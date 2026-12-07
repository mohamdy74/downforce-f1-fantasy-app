<!-- ARCHIVED 2026-12-07 (Arena B-03): this file documented the retired
"Carbon Night" system (background #0a0b10, radius 8/12/16/20, oklch red,
Archivo/Barlow) and variants (b)/(c) that were never built. The current
tokens live in design-system/downforce/tokens.json (regenerated from
src/index.css, both themes) and src/index.css. Kept here as history
only. Delete the original at docs/THEMES.md via GitHub Desktop / web
editor (snapshot pushes cannot delete files). -->

# Themes — Downforce F1 Fantasy

Only **(a) Carbon Night** is built into the app. (b) and (c) are documented
here as variants for a future theme switcher — do not treat them as shipped.

## (a) Carbon Night — default (built)

The website's dark-first "carbon black, F1 red, podium gold" system,
rebuilt fresh for this app (see `src/index.css`).

- Background `#0a0b10`; layered surfaces `#12141d` (base card) /
  `#1a1d29` (raised) / `#232739` (elevated); hairline border
  `rgba(255,255,255,0.08)`; cards carry a subtle top-light gradient
  (`rgba(255,255,255,0.045)` fading out by 40%) and soft shadows
  (`--shadow-card`, `--shadow-elevated`); radius scale 8/12/16/20px;
  spacing scale 4/8/12/16/24/32.
  Foreground near-white `#f5f6f8`; muted `#b9becf` (≥4.5:1 on surfaces).
- Primary / F1 red `#E10600` — also `oklch(0.573 0.239 28.5)` in the source
  tokens. Used for primary buttons, active tab, start lights.
- Podium gold accent `oklch(0.879 0.169 92)` (rendered ~`#e8b64c` in the
  app) — points, medals, kerb-strip centre, sprint accents.
- Fonts: **Archivo** (display/headings, italic, weights 700/800/900,
  incl. 800/900 italic), **Barlow** (body/UI, 400/500/600/700),
  **Barlow Semi Condensed** (numbers, tabular, 600/700/800) — bundled
  via `@fontsource/*` imports in `src/main.tsx`, no runtime CDN.
  System fallbacks (Arial Black / Arial / Arial Narrow) remain.
- Motifs: layered cards (see above), kerb strip (2px red→gold→red
  gradient, used once in the header and once in the home hero only),
  start-lights motif (5 small red lamps, 3 lit, soft glow), tabular
  numerals for timers/points, 3px team-colour bar (2px radius) on
  driver rows, 16px inputs (no iOS zoom), reduced-motion support.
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
