// Circuit outlines for the Weekend cards (white line on a dark chip;
// red line for the NEXT race). REDO 2026-11-28: every outline
// re-traced from the real track maps. All 24 circuits traced from
// their Wikimedia Commons track-map SVGs (main track path extracted,
// curves flattened, normalized to the 100x100 viewBox, RDP-simplified
// — see per-circuit sources below). Two special cases: Melbourne's
// source draws a filled ribbon (centerline derived from outer+inner
// edges); Las Vegas's source is also a filled ribbon (same treatment).
// Madrid (Madring) is APPROXIMATE: traced from the published layout
// (File:Madring (2026).svg); re-check against the official map before
// launch. Portimão's source path is open at T1 (3.4% gap) — the Z
// closes it with a straight chord, slightly cutting the corner.

const OUTLINES: Record<string, string> = {
  // Sakhir — svg-traced (Bahrain International Circuit--Grand Prix Layout.svg), 23 pts.
  Sakhir: 'M 39.8 78.3 L 6.2 77.9 L 10.1 71.8 L 7.5 63.0 L 13.5 22.1 L 17.5 22.6 L 27.6 33.3 L 34.2 36.5 L 35.8 47.0 L 49.3 57.5 L 46.9 59.2 L 23.8 56.9 L 20.6 58.6 L 18.3 62.9 L 70.6 63.4 L 71.8 59.0 L 69.9 54.4 L 57.5 47.6 L 54.2 41.2 L 58.5 28.9 L 63.5 26.2 L 94.0 74.4 L 87.9 78.0 Z',
  // Jeddah — svg-traced (2022 F1 CourseLayout Saudi Arabia.svg), 23 pts.
  Jeddah: 'M 75.8 35.7 L 62.0 47.2 L 62.3 50.0 L 48.0 56.0 L 45.9 60.4 L 40.1 60.9 L 36.7 65.3 L 32.8 67.0 L 28.1 64.6 L 20.3 65.7 L 7.1 71.5 L 6.4 74.5 L 9.6 75.3 L 18.1 69.0 L 33.7 69.8 L 48.4 60.4 L 54.9 53.8 L 63.1 51.3 L 67.6 45.9 L 81.8 44.4 L 90.7 36.0 L 93.8 25.0 L 91.6 24.8 Z',
  // Melbourne — svg-traced (Albert Park Circuit 2021.svg; centerline derived from the filled ribbon), 20 pts.
  Melbourne: 'M 35.9 69.9 L 32.6 64.7 L 19.2 62.1 L 8.3 57.3 L 10.7 51.0 L 6.2 42.3 L 14.2 26.6 L 24.4 23.7 L 30.5 25.5 L 37.7 32.7 L 42.6 47.7 L 49.0 52.9 L 61.3 55.0 L 66.5 51.3 L 78.3 52.6 L 94.0 64.1 L 86.1 72.9 L 75.6 69.5 L 74.4 75.3 L 72.4 76.3 Z',
  // Suzuka — svg-traced (2022 F1 CourseLayout Japan.svg), 29 pts. Figure-8 crossover preserved.
  Suzuka: 'M 75.8 45.2 L 93.5 67.0 L 91.8 73.7 L 88.6 73.0 L 83.9 65.6 L 78.6 64.2 L 75.4 57.6 L 68.6 55.4 L 69.1 47.2 L 66.5 44.3 L 58.4 43.7 L 49.7 52.0 L 42.9 52.5 L 39.8 39.1 L 41.3 32.3 L 34.4 40.1 L 27.7 41.2 L 18.4 36.8 L 12.7 26.5 L 8.3 26.4 L 6.1 28.4 L 7.7 32.4 L 17.2 39.0 L 43.0 48.8 L 49.2 47.0 L 58.9 38.9 L 61.3 40.2 L 65.6 38.0 L 70.9 39.8 Z',
  // Shanghai — svg-traced (Shanghai International Racing Circuit track map.svg), 33 pts. Snail curl + long straights.
  Shanghai: 'M 39.7 46.1 L 48.3 24.3 L 51.6 22.0 L 56.5 22.5 L 58.8 25.7 L 56.3 30.0 L 52.0 26.7 L 50.0 27.8 L 50.3 30.9 L 53.4 33.6 L 73.6 31.4 L 88.6 35.3 L 89.0 37.4 L 84.7 38.9 L 67.9 38.4 L 62.9 40.3 L 60.4 47.4 L 65.1 57.0 L 65.0 60.6 L 61.1 63.8 L 53.7 63.1 L 52.2 65.1 L 55.1 70.9 L 84.6 72.1 L 85.4 66.6 L 89.2 65.8 L 93.4 68.6 L 93.5 73.4 L 90.6 76.9 L 85.5 78.2 L 6.1 77.3 L 11.2 74.4 L 29.8 73.1 Z',
  // Miami — svg-traced (2022 F1 CourseLayout Miami.svg), 23 pts.
  Miami: 'M 40.1 37.0 L 61.4 49.8 L 55.5 61.3 L 47.2 63.1 L 29.8 54.3 L 20.4 57.1 L 13.1 53.0 L 7.1 55.5 L 6.5 60.2 L 20.1 62.5 L 38.7 62.4 L 51.0 66.3 L 60.6 66.0 L 88.5 54.9 L 89.3 53.4 L 85.5 50.6 L 85.4 47.8 L 91.7 46.3 L 94.0 43.0 L 93.2 36.5 L 16.4 34.4 L 22.2 38.8 L 32.0 35.7 Z',
  // Montréal — svg-traced (2022 F1 CourseLayout Canada.svg), 22 pts. Long loop + hairpin.
  Montréal: 'M 62.1 45.5 L 80.8 49.6 L 89.7 54.2 L 93.0 52.5 L 93.8 54.9 L 89.2 59.8 L 82.1 63.3 L 78.6 61.9 L 68.1 65.1 L 58.9 61.7 L 57.4 64.7 L 53.9 65.4 L 39.0 59.3 L 29.9 52.3 L 30.0 48.9 L 23.4 43.3 L 16.5 39.0 L 6.0 35.2 L 28.6 36.5 L 59.9 43.4 L 60.6 45.2 Z',
  // Monaco — svg-traced (Monte Carlo Formula 1 track map.svg), 36 pts. Harbour shape + hairpin hook.
  Monaco: 'M 6.4 66.3 L 7.1 60.1 L 11.6 46.6 L 19.3 34.7 L 44.3 40.7 L 62.9 42.8 L 68.2 40.0 L 68.8 35.0 L 67.5 30.3 L 70.9 26.0 L 84.4 19.1 L 85.7 20.6 L 85.5 30.2 L 87.0 29.7 L 86.7 23.2 L 89.4 22.8 L 93.9 24.6 L 84.1 39.9 L 78.9 44.0 L 72.2 46.5 L 59.5 47.3 L 47.5 44.9 L 44.7 46.0 L 39.7 43.5 L 22.7 38.9 L 16.2 46.8 L 15.7 48.8 L 17.3 51.1 L 15.6 58.3 L 14.1 63.4 L 11.6 64.2 L 10.8 65.9 L 11.0 73.0 L 14.0 80.4 L 6.6 79.1 Z',
  // Portimão — svg-traced (Autódromo do Algarve F1 Sectors.svg), 28 pts. Source path open at T1 — Z chord cuts the corner slightly.
  Portimão: 'M 6.0 55.7 L 12.4 46.1 L 17.6 55.9 L 58.0 56.9 L 57.8 54.2 L 44.1 48.9 L 26.3 50.2 L 21.1 41.6 L 23.8 39.7 L 47.6 43.8 L 59.5 32.5 L 62.8 31.5 L 67.4 33.1 L 67.5 46.3 L 69.7 50.2 L 80.5 55.1 L 82.8 54.5 L 83.2 51.9 L 76.5 41.6 L 77.7 38.5 L 82.0 37.7 L 85.8 40.6 L 93.6 53.3 L 92.3 62.7 L 89.2 66.3 L 84.1 68.5 L 12.3 67.7 L 9.3 66.6 Z',
  // Silverstone — svg-traced (Circuit Silverstone 2011.svg), 35 pts. Wide loop, pointed Stowe end.
  Silverstone: 'M 7.7 32.0 L 9.7 21.7 L 14.0 18.6 L 24.1 18.3 L 37.7 20.9 L 43.6 19.8 L 51.6 23.9 L 58.5 22.7 L 60.7 24.5 L 63.7 31.5 L 89.1 54.8 L 93.4 59.7 L 93.9 62.9 L 91.6 66.1 L 85.4 67.6 L 72.6 74.1 L 73.5 77.9 L 71.2 81.2 L 66.2 81.4 L 46.7 59.9 L 51.2 47.3 L 44.9 35.8 L 52.4 33.8 L 51.1 31.0 L 47.0 28.3 L 43.2 27.9 L 20.9 43.6 L 14.0 50.1 L 15.0 52.2 L 20.2 55.0 L 20.1 57.7 L 18.3 59.0 L 10.7 54.1 L 6.2 47.8 Z',
  // Spielberg — svg-traced (Circuit Red Bull Ring.svg), 21 pts. Paper-plane triangle.
  Spielberg: 'M 86.2 67.3 L 41.7 78.1 L 32.2 64.2 L 19.9 39.7 L 6.5 24.4 L 6.9 22.2 L 18.9 21.8 L 60.9 27.4 L 62.4 31.0 L 55.1 37.5 L 48.9 38.5 L 35.9 36.4 L 31.6 38.1 L 29.9 42.6 L 36.0 54.7 L 42.5 56.2 L 53.2 48.2 L 87.7 48.0 L 91.0 50.4 L 94.0 61.7 L 92.5 64.3 Z',
  // Spa-Francorchamps — svg-traced (Spa-Francorchamps of Belgium.svg), 27 pts. Big triangle, Kemmel diagonal.
  'Spa-Francorchamps': 'M 22.2 62.2 L 6.4 72.2 L 11.4 60.3 L 24.2 46.0 L 43.3 34.6 L 74.8 23.2 L 77.8 25.6 L 84.5 24.2 L 93.8 34.9 L 93.6 37.1 L 91.1 37.9 L 84.3 32.1 L 65.4 38.2 L 62.5 41.8 L 64.2 48.7 L 81.5 54.8 L 82.3 63.3 L 91.2 68.2 L 91.7 70.8 L 87.0 76.6 L 78.2 74.7 L 72.1 69.9 L 63.3 58.4 L 52.4 54.3 L 29.4 61.5 L 27.1 58.7 Z',
  // Budapest — svg-traced (2022 F1 CourseLayout Hungary.svg), 28 pts. Twisty bowl, straight along the bottom.
  Budapest: 'M 80.7 94.0 L 8.3 93.1 L 8.8 89.7 L 17.9 83.9 L 45.2 82.5 L 49.2 78.9 L 47.3 74.5 L 35.8 68.3 L 29.2 37.1 L 28.7 26.0 L 14.6 14.9 L 13.9 10.3 L 15.8 7.3 L 24.5 6.0 L 40.3 8.3 L 41.8 12.9 L 54.0 21.4 L 63.2 17.2 L 66.5 17.4 L 76.2 32.0 L 91.0 38.5 L 90.0 76.1 L 71.3 75.4 L 67.5 78.2 L 70.0 82.6 L 84.2 82.8 L 87.1 84.5 L 87.5 91.7 Z',
  // Monza — svg-traced (2022 F1 CourseLayout Italia.svg), 19 pts. Pistol: long bottom straight, Parabolica loop.
  Monza: 'M 75.2 72.1 L 39.8 72.1 L 38.7 70.2 L 28.0 72.2 L 21.1 70.3 L 15.5 63.4 L 12.2 45.3 L 10.4 44.0 L 6.2 33.3 L 6.4 30.6 L 18.5 28.0 L 28.0 41.3 L 46.1 59.0 L 49.9 58.8 L 53.5 61.2 L 92.4 62.3 L 93.9 65.9 L 91.0 69.9 L 85.0 71.7 Z',
  // Madrid (Madring) — APPROXIMATE: svg-traced from File:Madring (2026).svg, 28 pts. Re-check vs official map before launch.
  Madrid: 'M 13.6 74.9 L 9.2 48.4 L 6.5 47.3 L 6.1 42.4 L 8.9 38.7 L 24.4 29.1 L 34.1 25.5 L 48.8 27.8 L 61.9 22.8 L 65.2 24.7 L 75.8 22.8 L 81.1 26.9 L 90.3 24.9 L 93.9 29.1 L 92.8 33.8 L 88.8 36.2 L 83.1 34.8 L 71.2 26.4 L 65.3 32.9 L 56.7 33.8 L 53.2 38.0 L 54.4 47.3 L 45.2 53.5 L 43.6 63.5 L 28.1 66.8 L 28.9 74.4 L 16.3 77.2 L 13.7 75.4 Z',
  // Baku — svg-traced (2022 F1 CourseLayout Azerbaijan.svg), 19 pts. Long straight + castle pinch.
  Baku: 'M 49.0 52.3 L 86.9 74.2 L 93.7 62.5 L 64.6 45.6 L 59.2 53.0 L 48.1 47.8 L 45.7 49.5 L 31.5 45.8 L 35.3 38.7 L 33.9 35.2 L 34.9 32.8 L 23.6 26.5 L 20.3 25.8 L 13.4 28.3 L 6.1 34.1 L 8.7 48.0 L 16.8 46.8 L 25.3 48.4 L 32.0 46.7 Z',
  // Istanbul — svg-traced (Circuit Istanbul.svg), 24 pts. Turn 8 multi-apex bulge.
  Istanbul: 'M 14.4 89.6 L 51.7 80.9 L 53.0 78.8 L 51.3 71.0 L 55.1 65.1 L 65.6 60.4 L 81.3 58.3 L 81.8 48.5 L 90.6 47.9 L 90.4 42.7 L 63.9 27.7 L 69.9 24.1 L 88.3 26.8 L 92.6 23.6 L 94.0 18.8 L 88.4 10.8 L 84.1 10.3 L 52.7 20.4 L 54.3 26.8 L 45.7 56.0 L 6.2 80.1 L 6.9 82.2 L 11.5 83.1 L 11.3 89.6 Z',
  // Singapore — svg-traced (Marina Bay circuit 2023.svg — current layout, no old T16–19 chicane), 22 pts.
  Singapore: 'M 64.2 57.6 L 72.0 58.0 L 74.8 62.7 L 89.6 63.5 L 93.6 58.5 L 89.4 25.5 L 81.9 21.5 L 80.2 27.8 L 84.1 41.8 L 81.6 46.0 L 55.2 44.7 L 36.1 34.4 L 28.9 45.4 L 21.5 38.4 L 17.9 38.7 L 6.0 60.3 L 20.3 78.3 L 21.9 77.7 L 25.4 58.0 L 29.6 47.0 L 41.7 55.9 L 46.2 56.9 Z',
  // Austin — svg-traced (F1 circuits 2014-2018 Circuit of the Americas v2), 25 pts.
  Austin: 'M 92.6 8.5 L 66.0 28.2 L 34.8 46.5 L 45.0 54.5 L 40.8 56.4 L 35.5 52.8 L 30.7 53.7 L 40.1 62.8 L 40.3 67.0 L 36.6 71.5 L 30.0 72.2 L 18.2 65.9 L 6.5 77.3 L 6.3 79.1 L 10.0 80.5 L 51.8 91.5 L 44.6 78.1 L 55.9 56.3 L 56.3 48.1 L 59.7 45.1 L 67.6 45.2 L 72.3 36.9 L 77.9 37.9 L 87.5 31.1 L 93.7 11.2 Z',
  // Mexico City — svg-traced (2022 F1 CourseLayout Mexico.svg), 20 pts.
  'Mexico City': 'M 17.2 20.4 L 91.2 27.2 L 91.2 32.4 L 94.0 34.4 L 93.5 38.6 L 76.3 71.4 L 79.5 75.6 L 73.8 79.8 L 72.1 79.2 L 73.4 60.1 L 68.4 56.9 L 65.0 51.7 L 54.2 50.0 L 51.5 44.7 L 42.2 40.2 L 18.8 37.7 L 16.5 27.3 L 13.1 29.4 L 6.3 27.8 L 9.6 21.2 Z',
  // São Paulo — svg-traced (Autódromo José Carlos Pace (AKA Interlagos) track map.svg), 31 pts.
  'São Paulo': 'M 72.2 70.7 L 90.1 65.6 L 93.9 62.3 L 89.4 55.9 L 92.4 47.9 L 91.7 42.2 L 87.6 36.6 L 82.5 34.0 L 33.2 22.4 L 29.6 23.4 L 27.1 33.4 L 29.8 40.1 L 55.6 59.0 L 54.6 68.3 L 48.4 71.2 L 39.6 71.7 L 41.6 63.8 L 37.9 60.4 L 28.5 67.9 L 20.0 69.3 L 19.6 66.8 L 27.5 58.7 L 28.1 52.9 L 25.0 48.5 L 11.9 40.9 L 9.0 41.6 L 6.0 51.4 L 10.3 65.3 L 13.8 70.1 L 18.1 72.4 L 44.9 77.6 Z',
  // Las Vegas — svg-traced (2023 Las Vegas street circuit.svg; track is a filled ribbon, centerline derived from outer+inner edges), 18 pts.
  'Las Vegas': 'M 46.7 77.1 L 30.7 75.2 L 6.0 60.7 L 8.6 52.7 L 20.7 44.6 L 21.8 23.2 L 26.0 25.1 L 29.7 22.9 L 36.5 27.1 L 37.9 38.8 L 81.0 37.9 L 84.9 34.2 L 82.3 27.0 L 83.8 24.2 L 93.5 36.4 L 93.7 70.9 L 90.4 76.7 L 47.4 77.1 Z',
  // Lusail — svg-traced (Lusail International Circuit 2023.svg, black current layout), 29 pts.
  Lusail: 'M 47.2 81.8 L 17.7 81.5 L 13.6 79.8 L 13.2 74.7 L 25.4 67.6 L 26.6 63.7 L 13.7 54.0 L 6.4 28.9 L 14.0 25.2 L 17.3 26.0 L 23.2 41.0 L 26.1 42.8 L 30.5 20.7 L 33.1 18.4 L 36.3 18.8 L 41.0 29.0 L 47.2 35.8 L 44.4 48.4 L 48.3 51.3 L 55.9 48.4 L 61.7 43.3 L 71.5 23.0 L 83.6 21.5 L 86.2 23.2 L 91.7 34.6 L 78.9 52.7 L 93.7 75.9 L 93.2 79.8 L 90.3 81.4 Z',
  // Yas Marina — svg-traced (2022 F1 CourseLayout Abu Dhabi.svg; verified: the 3 sector overlays sum exactly to the st0 lap), 22 pts.
  'Yas Marina': 'M 43.4 36.6 L 47.5 63.9 L 58.7 61.7 L 62.6 54.2 L 65.6 52.4 L 77.8 54.2 L 93.9 51.5 L 92.5 49.1 L 37.3 29.7 L 37.0 33.1 L 26.1 37.5 L 12.9 52.9 L 6.1 66.2 L 8.4 70.1 L 13.7 68.0 L 15.2 56.3 L 19.0 50.3 L 25.6 48.8 L 27.1 54.2 L 32.2 54.9 L 33.0 39.8 L 40.2 35.5 Z',
}

/** Generic loop used only if a circuit has no outline yet. */
const FALLBACK = 'M50 16 A34 34 0 1 1 50 84 A34 34 0 1 1 50 16 Z'

/** The start/finish point is the traced path's origin: the source
    track-map SVGs draw the circuit from the start/finish line. */
function startPoint(d: string): { x: number; y: number } | null {
  const m = /^M\s*([0-9.]+)\s+([0-9.]+)/.exec(d)
  if (!m) return null
  return { x: Number(m[1]), y: Number(m[2]) }
}

export function TrackOutline({ circuit, isNext = false, showStart = false, className = 'h-11 w-11' }: {
  /** Must match the `circuit` field in season2027.ts. */
  circuit: string
  /** NEXT race: red line, matching the red card border. */
  isNext?: boolean
  /** Weekend detail only: mark the start/finish point on the outline. */
  showStart?: boolean
  className?: string
}) {
  const d = OUTLINES[circuit] ?? FALLBACK
  const start = showStart ? startPoint(d) : null
  // Label sits beside the dot, kept inside the viewBox.
  const labelX = start ? (start.x > 60 ? start.x - 6 : start.x + 6) : 0
  const labelY = start ? (start.y < 14 ? start.y + 12 : start.y - 6) : 0
  const labelAnchor = start && start.x > 60 ? 'end' : 'start'
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      stroke={isNext ? 'var(--color-f1red-text)' : 'var(--color-ink)'}
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
      {start && (
        <g>
          <circle cx={start.x} cy={start.y} r="4" fill="var(--color-f1red)" stroke="var(--color-carbon)" strokeWidth="1.5" />
          <text
            x={labelX}
            y={labelY}
            textAnchor={labelAnchor}
            fontFamily="'Barlow Semi Condensed', 'Arial Narrow', sans-serif"
            fontSize="8"
            fontWeight="700"
            letterSpacing="1"
            fill="var(--color-ink)"
            stroke="none"
          >
            START
          </text>
        </g>
      )}
    </svg>
  )
}
