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
//
// RENDERING 2026-12-01: the traces only span part of the square
// viewBox, so the component fits a tight viewBox around the traced
// points (the old fixed 0 0 100 100 left ~40% dead space). The raw
// polyline is drawn as-is (round joins/caps) — no Chaikin smoothing,
// so the true corners show. STROKE 2026-12-01: the outline is WHITE
// (var(--color-ink)) for every circuit; the START dot stays red.
// Stroke width is tuned per circuit (DETAIL_STROKE below): the
// tightest tracks (Monaco, Jeddah…) get a thin line so adjacent
// parallel sections stay distinct — widths come from the measured
// minimum distance between non-adjacent segments of each trace.
// TURN LABELS (official-style pass, 2026-12-01): every badge sits
// where the official formula1.com map puts it. LABEL_DIR records,
// per circuit per turn, the compass direction from the apex to the
// badge centre plus the official edge gap — transcribed from the
// official maps, not tuned. The placer still avoids track hits and
// overlaps, but deviation from the official direction costs 14 per
// radian, so the official side wins whenever it is clean. Badge
// style is the official one too: white circle, thin dark ring, dark
// bold number (Jeddah's official map is the exception: dark badges,
// white zero-padded numbers, on the line). One font size (2.2) for
// all circuits — the true official ratio would be unreadable on a
// phone-width render. START label: small red text right next to the
// dot (same clean-first search), placed AFTER the turn labels so it
// can dodge the adjacent turn (Jeddah T27, Monaco T19) — never
// across the line, never over a turn label.
// Sakhir data
// verified 2026-12-01 against the corner-by-corner layout (F1 Fandom
// / formula1.com): T1 west end of the main straight, T4 top-left
// peak, T5–T7 S, T8 150° hairpin kink, T9+T10 180° left onto the back
// straight, T11 eastern peak, T14 onto the main straight.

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

/** TRACK OUTLINE v3 (2026-12-01) — explicit turn + sector data.
    The v2 curvature heuristic misnumbered turns (Bahrain T10/T13/T14
    proven wrong vs the official F1 map; Las Vegas's trace ran the
    wrong way round). Turn positions now come from the source
    circuit-map SVGs themselves: each map's printed turn numbers were
    mapped onto the trace (nearest-point arc fraction), so the
    numbering follows the true lap direction from the start/finish
    line. Sector boundaries come from the SVGs' sector colours where
    the map prints them, else the midpoint in arc between the last
    turn of one sector and the first turn of the next (turn ranges
    from the FIA/official circuit maps). Never invented: Madrid's
    sectors are from race-report section descriptions (medium
    confidence, flagged in the report); Las Vegas sectors are
    pickyourpacef1's reading of the official F1 map. */
// Arc fraction of each turn apex, in TRUE LAP ORDER (f = 0 at the
// trace origin; arrays wrap where the origin falls mid-lap, e.g.
// Melbourne T1@0.974 then T2@0.013). Fixes applied on top of the
// raw SVG extraction: Istanbul T7 = 0.43 (westernmost point — the
// extracted 0.714 was a nearest-point artifact on a parallel
// straight); Shanghai T3 = 0.13 (extracted 0.026 was the same
// artifact); Spa drops the SVG's extra Raidillon/Kemmel numbers and
// adds the 2nd Pouhon apex (official 19, not the SVG's 20);
// Spielberg T1 = 0.151 (the SVG prints no T1 marker — the Niki
// Lauda Kurve, sharpest vertex after the origin); Singapore T2/T3
// swapped to monotonic; Las Vegas T3/T4, T7/T8 and T14/T15 swapped
// to monotonic after reversal.
const TURN_FRACS: Record<string, number[]> = {
  Sakhir: [0.067, 0.098, 0.12, 0.221, 0.286, 0.308, 0.33, 0.388, 0.439, 0.474, 0.582, 0.647, 0.724, 0.847, 0.891],
  Jeddah: [0.082, 0.101, 0.114, 0.166, 0.183, 0.21, 0.23, 0.243, 0.266, 0.283, 0.295, 0.309, 0.409, 0.455, 0.488, 0.503, 0.516, 0.535, 0.579, 0.612, 0.657, 0.697, 0.713, 0.735, 0.776, 0.844, 0.888],
  Melbourne: [0.974, 0.013, 0.112, 0.15, 0.192, 0.256, 0.293, 0.33, 0.386, 0.444, 0.537, 0.595, 0.728, 0.766],
  Suzuka: [0.109, 0.136, 0.183, 0.205, 0.233, 0.261, 0.302, 0.387, 0.414, 0.47, 0.494, 0.579, 0.648, 0.676, 0.855, 0.92, 0.923, 0.953],
  Shanghai: [0.059, 0.102, 0.13, 0.158, 0.213, 0.255, 0.353, 0.41, 0.439, 0.478, 0.526, 0.561, 0.605, 0.866, 0.874, 0.912],
  Miami: [0.081, 0.103, 0.117, 0.216, 0.271, 0.306, 0.313, 0.355, 0.418, 0.466, 0.587, 0.61, 0.63, 0.639, 0.647, 0.668, 0.917, 0.94, 0.978],
  'Montréal': [0.166, 0.221, 0.254, 0.271, 0.326, 0.376, 0.401, 0.549, 0.566, 0.707, 0.739, 0.818, 0.983, 0.992],
  Monaco: [0.118, 0.21, 0.281, 0.316, 0.42, 0.433, 0.48, 0.535, 0.579, 0.666, 0.699, 0.761, 0.821, 0.827, 0.864, 0.894, 0.931, 0.958, 0.974],
  'Portimão': [0.0, 0.034, 0.065, 0.185, 0.239, 0.287, 0.323, 0.403, 0.445, 0.471, 0.515, 0.562, 0.618, 0.714, 0.967],
  Silverstone: [0.038, 0.132, 0.147, 0.17, 0.198, 0.224, 0.386, 0.461, 0.476, 0.5, 0.587, 0.626, 0.661, 0.697, 0.735, 0.84, 0.888, 0.949],
  Spielberg: [0.151, 0.296, 0.364, 0.557, 0.612, 0.677, 0.751, 0.793, 0.924, 0.976],
  'Spa-Francorchamps': [0.016, 0.105, 0.152, 0.168, 0.344, 0.367, 0.38, 0.42, 0.492, 0.571, 0.59, 0.652, 0.673, 0.702, 0.758, 0.847, 0.897, 0.98, 0.997],
  Budapest: [0.183, 0.301, 0.346, 0.455, 0.512, 0.584, 0.596, 0.633, 0.666, 0.712, 0.752, 0.863, 0.907, 0.975],
  Monza: [0.157, 0.167, 0.247, 0.368, 0.378, 0.441, 0.496, 0.681, 0.698, 0.717, 0.889],
  Madrid: [0.105, 0.116, 0.149, 0.266, 0.305, 0.323, 0.377, 0.392, 0.41, 0.44, 0.468, 0.535, 0.624, 0.67, 0.719, 0.748, 0.761, 0.804, 0.842, 0.906, 0.935, 0.986],
  Baku: [0.188, 0.246, 0.39, 0.425, 0.482, 0.504, 0.563, 0.592, 0.601, 0.615, 0.619, 0.633, 0.688, 0.721, 0.761, 0.821, 0.857, 0.894, 0.918, 0.984],
  Istanbul: [0.122, 0.162, 0.26, 0.29, 0.318, 0.335, 0.43, 0.541, 0.688, 0.717, 0.817, 0.948, 0.97, 0.99],
  Singapore: [0.235, 0.262, 0.274, 0.288, 0.345, 0.433, 0.508, 0.547, 0.598, 0.687, 0.711, 0.712, 0.766, 0.861, 0.921, 0.026, 0.038, 0.085, 0.109],
  'Mexico City': [0.289, 0.309, 0.323, 0.496, 0.504, 0.538, 0.613, 0.636, 0.66, 0.703, 0.726, 0.857, 0.899, 0.914, 0.922, 0.942, 0.97],
  'São Paulo': [0.055, 0.083, 0.143, 0.325, 0.361, 0.465, 0.491, 0.521, 0.555, 0.61, 0.669, 0.751, 0.778, 0.828, 0.893],
  // Post-reversal fractions (the trace is reversed at load, so these
  // are f' = 1 - f of the extracted values). T14–T17 are the
  // parallel-Strip/pit-straight chicane — order fixed by sorting.
  // Las Vegas T7/T8 corrected 2026-12-01: the v3 extraction had T7
  // at R12 (0.662) and T8 mid-segment (0.673) — proven wrong by turn
  // handedness (T7 slow LEFT, T8 slow RIGHT, T9 slow LEFT — three
  // independent guides agree) vs the trace's corner directions
  // (R11 LEFT, R12 RIGHT, R13 LEFT). T7 = 0.647 (R11, the peak),
  // T8 = 0.662 (R12, the dip). T9 = 0.679 (R13, the corner) was
  // already right. This also fixes the reading order: the old
  // anchors put the 9 badge north of the dip (reading before 8).
  'Las Vegas': [0.362, 0.373, 0.422, 0.427, 0.576, 0.618, 0.647, 0.662, 0.679, 0.758, 0.808, 0.839, 0.96, 0.14, 0.157, 0.181, 0.303],
  Lusail: [0.098, 0.151, 0.199, 0.264, 0.311, 0.37, 0.424, 0.474, 0.502, 0.536, 0.579, 0.644, 0.677, 0.734, 0.789, 0.88],
  'Yas Marina': [0.104, 0.147, 0.19, 0.23, 0.301, 0.532, 0.537, 0.582, 0.739, 0.81, 0.839, 0.858, 0.879, 0.898, 0.962, 0.981],
  // No source-SVG numbers exist for COTA: mapped from the official
  // turn locations onto the trace's curvature anchors, with T1 at
  // the Big Red hairpin (the trace origin, which the v2 heuristic
  // missed) and the spurious main-straight kink dropped.
  Austin: [0.0, 0.218, 0.259, 0.273, 0.293, 0.309, 0.35, 0.382, 0.402, 0.445, 0.502, 0.65, 0.698, 0.775, 0.801, 0.815, 0.84, 0.87, 0.888, 0.925],
}

// Arc fractions where S1 ends and S2 ends (S3 runs from there to the
// start/finish line). SVG-derived where the source map colours the
// sectors; otherwise the midpoint in arc between the last turn of
// one sector and the first turn of the next.
const SECTOR_ENDS: Record<string, [number, number]> = {
  // S1/S2 and S2/S3 ends as arc fractions. Sourced from the official
  // FIA 2026 circuit maps (intermediate-line distances converted to
  // arc fractions via TURN_FRACS + lap length) for the 13 circuits
  // below, from the Commons F1-Sectors SVG (Portimão midpoints) and
  // Group C turn-ranges elsewhere. Cross-checked 2026-12-01 against
  // the Group A/B research reports: the SVG colour extraction had
  // put a boundary on the WRONG side of a turn on Melbourne (both),
  // Shanghai S2/S3, Miami S1/S2, Monaco S2/S3, Portimão (both),
  // Spielberg S1/S2, Budapest (both) and Madrid S2/S3 — those are
  // now the FIA positions. Madrid is now SOURCED (was an estimate):
  // FIA 2026 Madrid map, S1 ends 85 m before T7, S2 ends 40 m
  // before T16.
  Sakhir: [0.279, 0.696],
  Jeddah: [0.343, 0.673],
  Melbourne: [0.233, 0.359],
  Suzuka: [0.368, 0.809],
  Shanghai: [0.227, 0.499],
  Miami: [0.375, 0.681],
  'Montréal': [0.342, 0.663],
  Monaco: [0.402, 0.8],
  'Portimão': [0.212, 0.458],
  Silverstone: [0.205, 0.705],
  Spielberg: [0.325, 0.737],
  'Spa-Francorchamps': [0.323, 0.751],
  Budapest: [0.436, 0.775],
  Monza: [0.328, 0.645],
  Madrid: [0.361, 0.741],
  Baku: [0.475, 0.812],
  Istanbul: [0.383, 0.767],
  Singapore: [0.528, 0.814],
  'Mexico City': [0.455, 0.81],
  'São Paulo': [0.271, 0.702],
  'Las Vegas': [0.597, 0.824],
  Lusail: [0.341, 0.612],
  'Yas Marina': [0.261, 0.71],
  Austin: [0.33, 0.674],
}

// Arc fraction of the start/finish line. Midpoint of the main
// straight (between the last turn and T1) unless the source SVG pins
// it directly (Sakhir: S1 starts at 0.94). The v2 code drew START at
// the trace origin, which is NOT the start/finish on Melbourne,
// Singapore and Las Vegas (and is 6% off on Sakhir).
const START_FRAC: Record<string, number> = {
  Sakhir: 0.94,
  Jeddah: 0.985,
  Melbourne: 0.87,
  Suzuka: 0.031,
  Shanghai: 0.986,
  Miami: 0.03,
  'Montréal': 0.079,
  Monaco: 0.046,
  'Portimão': 0.984,
  Silverstone: 0.994,
  Spielberg: 0.064,
  'Spa-Francorchamps': 0.007,
  Budapest: 0.079,
  Monza: 0.023,
  Madrid: 0.046,
  Baku: 0.086,
  Istanbul: 0.056,
  Singapore: 0.172,
  'Mexico City': 0.13,
  'São Paulo': 0.974,
  'Las Vegas': 0.333,
  Lusail: 0.989,
  'Yas Marina': 0.043,
  Austin: 0.963,
}

/** Sector palette (v3): three design-system tokens that read clearly
    on the dark track bg and stay distinct from each other, from white
    and from gold (gold stays P1/winner-only) and from the brand red
    (red stays the START marker, so the dot + label stay legible on
    every sector). S1 blue, S2 green, S3 orange. */
const SECTOR_COLORS = ['#0099e0', '#20c45f', '#ff8918'] as const

/** The one reversed trace: Las Vegas's polyline runs clockwise on
    screen while the real lap is anti-clockwise, so its numbering was
    exactly mirrored (app T1 sat where real T17 is). Reversed at load
    (origin kept) — TURN_FRACS / SECTOR_ENDS / START_FRAC above are
    already in the reversed frame. */
const REVERSED_TRACE = new Set(['Las Vegas'])

type Pt = { x: number; y: number }

/** Parse an "M x y L x y ... Z" polyline into points. Returns null for
    paths with other commands (e.g. the arc FALLBACK) — those render as-is. */
function parsePolyline(d: string): Pt[] | null {
  const tokens = d.trim().split(/[\s,]+/)
  const pts: Pt[] = []
  let i = 0
  while (i < tokens.length) {
    const cmd = tokens[i]
    if (cmd === 'Z') { i += 1; continue }
    if (cmd !== 'M' && cmd !== 'L') return null
    const x = Number(tokens[i + 1])
    const y = Number(tokens[i + 2])
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    pts.push({ x, y })
    i += 3
  }
  return pts.length >= 3 ? pts : null
}

/** Detail-view stroke width per circuit (viewBox units). Measured
    2026-12-01 as the minimum distance between non-adjacent segments
    of each trace (Suzuka's figure-8 crossing excluded): the tightest
    tracks get a thin line so parallel sections stay distinct, open
    tracks keep a bolder line. Tiers: <1.2 → 0.9, 1.2–2.0 → 1.4,
    2.0–2.5 → 1.9, >2.5 → 2.4. */
export const DETAIL_STROKE: Record<string, number> = {
  // Tier A — very tight: Madrid 0.51, Jeddah 0.64, Las Vegas 0.70,
  // Baku 0.74, Miami 0.87, Suzuka 0.93, Monaco 1.05
  Madrid: 0.9, Jeddah: 0.9, 'Las Vegas': 0.9, Baku: 0.9, Miami: 0.9, Suzuka: 0.9, Monaco: 0.9,
  // Tier B — tight: Montréal 1.53, Singapore 1.71, Mexico City 1.80, Austin 1.81
  Montréal: 1.4, Singapore: 1.4, 'Mexico City': 1.4, Austin: 1.4,
  // Tier C — medium: Shanghai 2.14, Monza 2.20, Spa 2.21, Istanbul 2.21,
  // Silverstone 2.22, Spielberg 2.24, Melbourne 2.24, Portimão 2.38
  Shanghai: 1.9, Monza: 1.9, 'Spa-Francorchamps': 1.9, Istanbul: 1.9, Silverstone: 1.9, Spielberg: 1.9, Melbourne: 1.9, 'Portimão': 1.9,
  // Tier D — open: São Paulo 2.53, Yas Marina 2.60, Sakhir 2.82, Lusail 3.11, Budapest 3.31
  'São Paulo': 2.4, 'Yas Marina': 2.4, Sakhir: 2.4, Lusail: 2.4, Budapest: 2.4,
}

/** A turn anchor: the point on the trace where a T-label sits, plus
    the outward unit vector — the direction from the apex away from
    the corner's inside (normalize(u1 - u2) of the incoming/outgoing
    directions; for split-fill midpoints on a straight, the
    perpendicular away from the track centroid). Labels are placed
    along this vector first, so each number sits exactly beside its
    own corner, on the correct side of the line. */
type Anchor = { p: Pt; out: Pt }

function unit(x: number, y: number): Pt {
  const l = Math.hypot(x, y) || 1
  return { x: x / l, y: y / l }
}

/** Outward unit vector at trace vertex i (see Anchor). Verified by
    hand: for a left turn (east→north) this is (1,-1)/√2 — the outside
    of the elbow; for a right turn (east→south) it's (1,1)/√2. */
function vertexOut(pts: Pt[], i: number): Pt {
  const n = pts.length
  const p = pts[(i - 1 + n) % n]!
  const c = pts[i]!
  const q = pts[(i + 1) % n]!
  const u1 = unit(c.x - p.x, c.y - p.y)
  const u2 = unit(q.x - c.x, q.y - c.y)
  const ox = u1.x - u2.x
  const oy = u1.y - u2.y
  // Near-straight vertex (|turn| ~ 15° gives |u1-u2| ~ 0.26): fall
  // back to a perpendicular so the direction stays stable.
  if (Math.hypot(ox, oy) < 0.2) return { x: -u1.y, y: u1.x }
  return unit(ox, oy)
}

/** Arc-length table for a closed polyline (v3 helpers). */
function arcTable(pts: Pt[]): { cum: number[]; total: number } {
  const cum: number[] = [0]
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!
    const b = pts[(i + 1) % pts.length]!
    cum.push(cum[i]! + Math.hypot(b.x - a.x, b.y - a.y))
  }
  return { cum, total: cum[pts.length]! }
}

/** Point + unit tangent at arc length s (wraps around the lap). */
function pointAtArc(pts: Pt[], cum: number[], total: number, s: number): { p: Pt; u: Pt } {
  const t = ((s % total) + total) % total
  for (let i = 0; i < pts.length; i++) {
    if (t >= cum[i]! && t <= cum[i + 1]!) {
      const a = pts[i]!
      const b = pts[(i + 1) % pts.length]!
      const len = cum[i + 1]! - cum[i]!
      const f = len === 0 ? 0 : (t - cum[i]!) / len
      return { p: { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }, u: unit(b.x - a.x, b.y - a.y) }
    }
  }
  return { p: pts[0]!, u: unit(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y) }
}

/** Point at arc fraction f (0..1, wraps). */
function pointAtFrac(pts: Pt[], f: number): Pt {
  const { cum, total } = arcTable(pts)
  return pointAtArc(pts, cum, total, f * total).p
}

/** Points along the closed trace from arc fraction f0 to f1 (going
    forward, wrapping past 1.0). Endpoints are interpolated; the
    vertices strictly between them are included. One sector's
    coloured segment. */
function arcSlice(pts: Pt[], f0: number, f1: number): Pt[] {
  const { cum, total } = arcTable(pts)
  const s0 = (((f0 % 1) + 1) % 1) * total
  let s1 = (((f1 % 1) + 1) % 1) * total
  if (s1 <= s0) s1 += total
  const out: Pt[] = [pointAtArc(pts, cum, total, s0).p]
  // Vertices in lap order starting just after s0: first the suffix
  // (cum > s0), then the prefix (cum <= s0, next lap). The old
  // version missed the prefix when s0 fell past the last vertex.
  let j = pts.length
  for (let i = 0; i < pts.length; i++) if (cum[i]! > s0) { j = i; break }
  const order: number[] = []
  for (let i = j; i < pts.length; i++) order.push(i)
  for (let i = 0; i < j; i++) order.push(i)
  for (const i of order) {
    let s = cum[i]!
    if (i < j) s += total
    if (s <= s0 || s >= s1) continue
    out.push(pts[i]!)
  }
  out.push(pointAtArc(pts, cum, total, s1).p)
  return out
}

function pointsToOpenD(pts: Pt[]): string {
  const r = (n: number) => Math.round(n * 10) / 10
  return `M ${r(pts[0]!.x)} ${r(pts[0]!.y)}` + pts.slice(1).map((p) => ` L ${r(p.x)} ${r(p.y)}`).join('')
}

/** Official F1 map label directions — copied from the official
    formula1.com circuit maps (2027 pages where they exist),
    one entry per turn, per circuit. `dir` is the compass
    direction from the turn's apex to the badge centre as
    printed on the official map (0=N, 90=E, 180=S, 270=W,
    clockwise, screen coordinates, y down). `gap` is the
    official edge gap: touching = edge on the line,
    tight = under half a badge diameter, near = about one
    badge diameter, far = more than one (only where the
    official map genuinely displaces the badge).
    Source JSONs: ~/workspace/.critique/official-maps/*.json.
    Nothing here is tuned or probed — it is a transcription.
    Correction 2026-12-01 (verified against the official Jeddah
    map at 3x zoom): Jeddah T14/T16 were transcribed N (0) but
    both badges sit BELOW the lower leg on the official map,
    so both are S (180) — same as their neighbours T15/T17/T18. */
type OfficialLabel = { dir: number; gap: 'touching' | 'tight' | 'near' | 'far' }
const LABEL_DIR: Record<string, Partial<Record<number, OfficialLabel>>> = {
  'Sakhir': { 1: { dir: 250, gap: 'near' }, 2: { dir: 270, gap: 'near' }, 3: { dir: 270, gap: 'near' }, 4: { dir: 0, gap: 'tight' }, 5: { dir: 315, gap: 'near' }, 6: { dir: 45, gap: 'near' }, 7: { dir: 270, gap: 'near' }, 8: { dir: 90, gap: 'tight' }, 9: { dir: 0, gap: 'near' }, 10: { dir: 270, gap: 'near' }, 11: { dir: 90, gap: 'near' }, 12: { dir: 270, gap: 'near' }, 13: { dir: 0, gap: 'tight' }, 14: { dir: 90, gap: 'tight' }, 15: { dir: 180, gap: 'tight' } },
  'Jeddah': { 1: { dir: 315, gap: 'tight' }, 2: { dir: 0, gap: 'touching' }, 3: { dir: 315, gap: 'touching' }, 4: { dir: 315, gap: 'touching' }, 5: { dir: 0, gap: 'tight' }, 6: { dir: 0, gap: 'tight' }, 7: { dir: 45, gap: 'tight' }, 8: { dir: 225, gap: 'tight' }, 9: { dir: 180, gap: 'tight' }, 10: { dir: 0, gap: 'tight' }, 11: { dir: 0, gap: 'tight' }, 12: { dir: 0, gap: 'tight' }, 13: { dir: 45, gap: 'touching' }, 14: { dir: 180, gap: 'touching' }, 15: { dir: 180, gap: 'touching' }, 16: { dir: 180, gap: 'touching' }, 17: { dir: 180, gap: 'touching' }, 18: { dir: 180, gap: 'touching' }, 19: { dir: 180, gap: 'touching' }, 20: { dir: 135, gap: 'touching' }, 21: { dir: 0, gap: 'touching' }, 22: { dir: 180, gap: 'tight' }, 23: { dir: 225, gap: 'tight' }, 24: { dir: 0, gap: 'touching' }, 25: { dir: 0, gap: 'touching' }, 26: { dir: 270, gap: 'tight' }, 27: { dir: 225, gap: 'touching' } },
  'Melbourne': { 1: { dir: 180, gap: 'near' }, 2: { dir: 45, gap: 'near' }, 3: { dir: 225, gap: 'near' }, 4: { dir: 90, gap: 'near' }, 5: { dir: 270, gap: 'tight' }, 6: { dir: 315, gap: 'tight' }, 7: { dir: 90, gap: 'near' }, 8: { dir: 0, gap: 'tight' }, 9: { dir: 180, gap: 'near' }, 10: { dir: 0, gap: 'tight' }, 11: { dir: 90, gap: 'near' }, 12: { dir: 90, gap: 'near' }, 13: { dir: 0, gap: 'tight' }, 14: { dir: 180, gap: 'near' } },
  'Suzuka': { 1: { dir: 90, gap: 'near' }, 2: { dir: 180, gap: 'tight' }, 3: { dir: 225, gap: 'near' }, 4: { dir: 270, gap: 'near' }, 5: { dir: 90, gap: 'near' }, 6: { dir: 270, gap: 'near' }, 7: { dir: 0, gap: 'near' }, 8: { dir: 180, gap: 'near' }, 9: { dir: 180, gap: 'near' }, 10: { dir: 90, gap: 'near' }, 11: { dir: 0, gap: 'tight' }, 12: { dir: 270, gap: 'near' }, 13: { dir: 0, gap: 'tight' }, 14: { dir: 270, gap: 'tight' }, 15: { dir: 270, gap: 'near' }, 16: { dir: 0, gap: 'tight' }, 17: { dir: 0, gap: 'tight' }, 18: { dir: 0, gap: 'tight' } },
  'Shanghai': { 1: { dir: 0, gap: 'tight' }, 2: { dir: 90, gap: 'near' }, 3: { dir: 270, gap: 'near' }, 4: { dir: 180, gap: 'near' }, 5: { dir: 0, gap: 'tight' }, 6: { dir: 90, gap: 'near' }, 7: { dir: 90, gap: 'near' }, 8: { dir: 90, gap: 'near' }, 9: { dir: 0, gap: 'tight' }, 10: { dir: 180, gap: 'near' }, 11: { dir: 180, gap: 'near' }, 12: { dir: 0, gap: 'tight' }, 13: { dir: 90, gap: 'near' }, 14: { dir: 225, gap: 'near' }, 15: { dir: 0, gap: 'tight' }, 16: { dir: 0, gap: 'near' } },
  'Miami': { 1: { dir: 90, gap: 'near' }, 2: { dir: 270, gap: 'near' }, 3: { dir: 90, gap: 'near' }, 4: { dir: 0, gap: 'tight' }, 5: { dir: 180, gap: 'near' }, 6: { dir: 0, gap: 'tight' }, 7: { dir: 270, gap: 'tight' }, 8: { dir: 180, gap: 'tight' }, 9: { dir: 180, gap: 'near' }, 10: { dir: 180, gap: 'near' }, 11: { dir: 90, gap: 'tight' }, 12: { dir: 270, gap: 'near' }, 13: { dir: 90, gap: 'near' }, 14: { dir: 90, gap: 'tight' }, 15: { dir: 270, gap: 'near' }, 16: { dir: 0, gap: 'tight' }, 17: { dir: 270, gap: 'tight' }, 18: { dir: 180, gap: 'near' }, 19: { dir: 0, gap: 'near' } },
  'Montréal': { 1: { dir: 270, gap: 'near' }, 2: { dir: 90, gap: 'tight' }, 3: { dir: 180, gap: 'near' }, 4: { dir: 0, gap: 'tight' }, 5: { dir: 180, gap: 'near' }, 6: { dir: 0, gap: 'tight' }, 7: { dir: 180, gap: 'near' }, 8: { dir: 270, gap: 'near' }, 9: { dir: 90, gap: 'near' }, 10: { dir: 270, gap: 'tight' }, 11: { dir: 0, gap: 'tight' }, 12: { dir: 180, gap: 'near' }, 13: { dir: 45, gap: 'tight' }, 14: { dir: 225, gap: 'near' } },
  'Monaco': { 1: { dir: 0, gap: 'tight' }, 2: { dir: 180, gap: 'near' }, 3: { dir: 180, gap: 'near' }, 4: { dir: 270, gap: 'near' }, 5: { dir: 90, gap: 'tight' }, 6: { dir: 180, gap: 'near' }, 7: { dir: 270, gap: 'near' }, 8: { dir: 90, gap: 'tight' }, 9: { dir: 180, gap: 'near' }, 10: { dir: 180, gap: 'tight' }, 11: { dir: 315, gap: 'near' }, 12: { dir: 0, gap: 'tight' }, 13: { dir: 90, gap: 'near' }, 14: { dir: 90, gap: 'near' }, 15: { dir: 270, gap: 'near' }, 16: { dir: 270, gap: 'near' }, 17: { dir: 90, gap: 'near' }, 18: { dir: 135, gap: 'near' }, 19: { dir: 270, gap: 'tight' } },
  'Portimão': { 1: { dir: 225, gap: 'tight' }, 2: { dir: 270, gap: 'tight' }, 3: { dir: 0, gap: 'tight' }, 4: { dir: 180, gap: 'near' }, 5: { dir: 90, gap: 'tight' }, 6: { dir: 180, gap: 'near' }, 7: { dir: 0, gap: 'near' }, 8: { dir: 315, gap: 'tight' }, 9: { dir: 0, gap: 'near' }, 10: { dir: 315, gap: 'tight' }, 11: { dir: 45, gap: 'tight' }, 12: { dir: 270, gap: 'near' }, 13: { dir: 135, gap: 'near' }, 14: { dir: 0, gap: 'tight' }, 15: { dir: 90, gap: 'tight' } },
  'Silverstone': { 1: { dir: 90, gap: 'tight' }, 2: { dir: 270, gap: 'near' }, 3: { dir: 90, gap: 'near' }, 4: { dir: 270, gap: 'near' }, 5: { dir: 180, gap: 'near' }, 6: { dir: 180, gap: 'near' }, 7: { dir: 270, gap: 'near' }, 8: { dir: 90, gap: 'near' }, 9: { dir: 90, gap: 'tight' }, 10: { dir: 45, gap: 'near' }, 11: { dir: 180, gap: 'near' }, 12: { dir: 0, gap: 'near' }, 13: { dir: 180, gap: 'near' }, 14: { dir: 315, gap: 'near' }, 15: { dir: 270, gap: 'tight' }, 16: { dir: 90, gap: 'near' }, 17: { dir: 270, gap: 'near' }, 18: { dir: 0, gap: 'tight' } },
  'Spielberg': { 1: { dir: 180, gap: 'tight' }, 2: { dir: 45, gap: 'near' }, 3: { dir: 270, gap: 'tight' }, 4: { dir: 45, gap: 'tight' }, 5: { dir: 180, gap: 'near' }, 6: { dir: 270, gap: 'near' }, 7: { dir: 180, gap: 'near' }, 8: { dir: 315, gap: 'near' }, 9: { dir: 0, gap: 'tight' }, 10: { dir: 90, gap: 'near' } },
  'Spa-Francorchamps': { 1: { dir: 225, gap: 'tight' }, 2: { dir: 90, gap: 'near' }, 3: { dir: 270, gap: 'near' }, 4: { dir: 180, gap: 'near' }, 5: { dir: 0, gap: 'tight' }, 6: { dir: 180, gap: 'near' }, 7: { dir: 0, gap: 'tight' }, 8: { dir: 135, gap: 'near' }, 9: { dir: 270, gap: 'near' }, 10: { dir: 270, gap: 'near' }, 11: { dir: 90, gap: 'near' }, 12: { dir: 270, gap: 'near' }, 13: { dir: 90, gap: 'near' }, 14: { dir: 90, gap: 'near' }, 15: { dir: 180, gap: 'near' }, 16: { dir: 45, gap: 'near' }, 17: { dir: 0, gap: 'tight' }, 18: { dir: 180, gap: 'near' }, 19: { dir: 0, gap: 'tight' } },
  'Budapest': { 1: { dir: 350, gap: 'tight' }, 2: { dir: 110, gap: 'tight' }, 3: { dir: 315, gap: 'tight' }, 4: { dir: 45, gap: 'tight' }, 5: { dir: 0, gap: 'tight' }, 6: { dir: 90, gap: 'tight' }, 7: { dir: 315, gap: 'tight' }, 8: { dir: 90, gap: 'tight' }, 9: { dir: 90, gap: 'tight' }, 10: { dir: 135, gap: 'tight' }, 11: { dir: 180, gap: 'tight' }, 12: { dir: 190, gap: 'tight' }, 13: { dir: 350, gap: 'tight' }, 14: { dir: 225, gap: 'tight' } },
  'Monza': { 1: { dir: 180, gap: 'tight' }, 2: { dir: 0, gap: 'tight' }, 3: { dir: 270, gap: 'tight' }, 4: { dir: 90, gap: 'tight' }, 5: { dir: 270, gap: 'tight' }, 6: { dir: 270, gap: 'tight' }, 7: { dir: 0, gap: 'tight' }, 8: { dir: 225, gap: 'tight' }, 9: { dir: 0, gap: 'tight' }, 10: { dir: 0, gap: 'tight' }, 11: { dir: 90, gap: 'tight' } },
  'Madrid': { 1: { dir: 270, gap: 'tight' }, 2: { dir: 270, gap: 'tight' }, 3: { dir: 315, gap: 'tight' }, 4: { dir: 0, gap: 'tight' }, 5: { dir: 0, gap: 'tight' }, 6: { dir: 180, gap: 'tight' }, 7: { dir: 0, gap: 'tight' }, 8: { dir: 180, gap: 'tight' }, 9: { dir: 0, gap: 'tight' }, 10: { dir: 0, gap: 'tight' }, 11: { dir: 180, gap: 'near' }, 12: { dir: 90, gap: 'tight' }, 13: { dir: 330, gap: 'tight' }, 14: { dir: 180, gap: 'tight' }, 15: { dir: 270, gap: 'tight' }, 16: { dir: 270, gap: 'tight' }, 17: { dir: 90, gap: 'tight' }, 18: { dir: 270, gap: 'tight' }, 19: { dir: 90, gap: 'tight' }, 20: { dir: 0, gap: 'tight' }, 21: { dir: 135, gap: 'tight' }, 22: { dir: 180, gap: 'tight' } },
  'Baku': { 1: { dir: 135, gap: 'tight' }, 2: { dir: 90, gap: 'tight' }, 3: { dir: 0, gap: 'tight' }, 4: { dir: 135, gap: 'tight' }, 5: { dir: 0, gap: 'tight' }, 6: { dir: 225, gap: 'tight' }, 7: { dir: 225, gap: 'tight' }, 8: { dir: 90, gap: 'near' }, 9: { dir: 90, gap: 'near' }, 10: { dir: 90, gap: 'near' }, 11: { dir: 90, gap: 'far' }, 12: { dir: 45, gap: 'near' }, 13: { dir: 0, gap: 'tight' }, 14: { dir: 315, gap: 'tight' }, 15: { dir: 270, gap: 'tight' }, 16: { dir: 225, gap: 'tight' }, 17: { dir: 0, gap: 'tight' }, 18: { dir: 180, gap: 'tight' }, 19: { dir: 180, gap: 'near' }, 20: { dir: 200, gap: 'near' } },
  'Istanbul': { 1: { dir: 135, gap: 'tight' }, 2: { dir: 315, gap: 'tight' }, 3: { dir: 135, gap: 'tight' }, 4: { dir: 45, gap: 'tight' }, 5: { dir: 90, gap: 'tight' }, 6: { dir: 90, gap: 'tight' }, 7: { dir: 315, gap: 'tight' }, 8: { dir: 90, gap: 'tight' }, 9: { dir: 330, gap: 'tight' }, 10: { dir: 270, gap: 'tight' }, 11: { dir: 315, gap: 'tight' }, 12: { dir: 270, gap: 'tight' }, 13: { dir: 90, gap: 'tight' }, 14: { dir: 225, gap: 'tight' } },
  'Singapore': { 1: { dir: 90, gap: 'tight' }, 2: { dir: 135, gap: 'tight' }, 3: { dir: 0, gap: 'tight' }, 4: { dir: 270, gap: 'tight' }, 5: { dir: 90, gap: 'tight' }, 6: { dir: 180, gap: 'tight' }, 7: { dir: 0, gap: 'tight' }, 8: { dir: 135, gap: 'tight' }, 9: { dir: 0, gap: 'tight' }, 10: { dir: 270, gap: 'tight' }, 11: { dir: 90, gap: 'tight' }, 12: { dir: 225, gap: 'tight' }, 13: { dir: 90, gap: 'tight' }, 14: { dir: 315, gap: 'tight' }, 15: { dir: 0, gap: 'tight' }, 16: { dir: 45, gap: 'tight' }, 17: { dir: 225, gap: 'tight' }, 18: { dir: 180, gap: 'tight' }, 19: { dir: 90, gap: 'tight' } },
  'Austin': { 1: { dir: 180, gap: 'tight' }, 2: { dir: 90, gap: 'tight' }, 3: { dir: 135, gap: 'tight' }, 4: { dir: 180, gap: 'tight' }, 5: { dir: 135, gap: 'tight' }, 6: { dir: 45, gap: 'tight' }, 7: { dir: 180, gap: 'tight' }, 8: { dir: 0, gap: 'tight' }, 9: { dir: 180, gap: 'tight' }, 10: { dir: 135, gap: 'tight' }, 11: { dir: 45, gap: 'tight' }, 12: { dir: 315, gap: 'tight' }, 13: { dir: 135, gap: 'near' }, 14: { dir: 135, gap: 'near' }, 15: { dir: 315, gap: 'tight' }, 16: { dir: 270, gap: 'tight' }, 17: { dir: 270, gap: 'tight' }, 18: { dir: 225, gap: 'tight' }, 19: { dir: 0, gap: 'tight' }, 20: { dir: 270, gap: 'tight' } },
  'Mexico City': { 1: { dir: 45, gap: 'tight' }, 2: { dir: 135, gap: 'tight' }, 3: { dir: 90, gap: 'tight' }, 4: { dir: 90, gap: 'tight' }, 5: { dir: 90, gap: 'tight' }, 6: { dir: 180, gap: 'tight' }, 7: { dir: 135, gap: 'tight' }, 8: { dir: 225, gap: 'tight' }, 9: { dir: 45, gap: 'tight' }, 10: { dir: 225, gap: 'tight' }, 11: { dir: 0, gap: 'tight' }, 12: { dir: 180, gap: 'tight' }, 13: { dir: 90, gap: 'tight' }, 14: { dir: 315, gap: 'tight' }, 15: { dir: 225, gap: 'tight' }, 16: { dir: 270, gap: 'tight' }, 17: { dir: 0, gap: 'tight' } },
  'São Paulo': { 1: { dir: 270, gap: 'tight' }, 2: { dir: 270, gap: 'tight' }, 3: { dir: 270, gap: 'tight' }, 4: { dir: 180, gap: 'tight' }, 5: { dir: 90, gap: 'tight' }, 6: { dir: 270, gap: 'tight' }, 7: { dir: 315, gap: 'tight' }, 8: { dir: 0, gap: 'tight' }, 9: { dir: 135, gap: 'tight' }, 10: { dir: 45, gap: 'tight' }, 11: { dir: 270, gap: 'tight' }, 12: { dir: 135, gap: 'tight' }, 13: { dir: 90, gap: 'tight' }, 14: { dir: 45, gap: 'tight' }, 15: { dir: 0, gap: 'tight' } },
  'Las Vegas': { 1: { dir: 0, gap: 'tight' }, 2: { dir: 315, gap: 'tight' }, 3: { dir: 135, gap: 'tight' }, 4: { dir: 180, gap: 'tight' }, 5: { dir: 180, gap: 'tight' }, 6: { dir: 45, gap: 'tight' }, 7: { dir: 0, gap: 'tight' }, 8: { dir: 180, gap: 'tight' }, 9: { dir: 315, gap: 'tight' }, 10: { dir: 90, gap: 'tight' }, 11: { dir: 270, gap: 'tight' }, 12: { dir: 270, gap: 'tight' }, 13: { dir: 180, gap: 'tight' }, 14: { dir: 135, gap: 'tight' }, 15: { dir: 315, gap: 'tight' }, 16: { dir: 90, gap: 'tight' }, 17: { dir: 90, gap: 'tight' } },
  'Lusail': { 1: { dir: 225, gap: 'tight' }, 2: { dir: 270, gap: 'tight' }, 3: { dir: 315, gap: 'tight' }, 4: { dir: 315, gap: 'tight' }, 5: { dir: 0, gap: 'tight' }, 6: { dir: 180, gap: 'tight' }, 7: { dir: 0, gap: 'tight' }, 8: { dir: 90, gap: 'tight' }, 9: { dir: 90, gap: 'tight' }, 10: { dir: 135, gap: 'tight' }, 11: { dir: 225, gap: 'tight' }, 12: { dir: 0, gap: 'tight' }, 13: { dir: 45, gap: 'tight' }, 14: { dir: 90, gap: 'tight' }, 15: { dir: 90, gap: 'tight' }, 16: { dir: 0, gap: 'tight' } },
  'Yas Marina': { 1: { dir: 180, gap: 'tight' }, 2: { dir: 180, gap: 'tight' }, 3: { dir: 0, gap: 'tight' }, 4: { dir: 180, gap: 'tight' }, 5: { dir: 90, gap: 'tight' }, 6: { dir: 0, gap: 'tight' }, 7: { dir: 315, gap: 'tight' }, 8: { dir: 315, gap: 'tight' }, 9: { dir: 225, gap: 'tight' }, 10: { dir: 315, gap: 'tight' }, 11: { dir: 0, gap: 'tight' }, 12: { dir: 0, gap: 'tight' }, 13: { dir: 180, gap: 'tight' }, 14: { dir: 180, gap: 'tight' }, 15: { dir: 315, gap: 'tight' }, 16: { dir: 45, gap: 'tight' } },
}

/** Official sub-turn directions (Madrid 5A/20A only). */
const SUB_TURN_DIR: Record<string, Partial<Record<string, OfficialLabel>>> = {
  'Madrid': { '20A': { dir: 270, gap: 'tight' }, '5A': { dir: 0, gap: 'tight' } },
}
/** Edge gap (viewBox units) for each official gap class: the
    distance from the track line to the badge's near edge. */
const GAP_EDGE: Record<OfficialLabel['gap'], number> = { touching: 0.2, tight: 0.7, near: 2.4, far: 4.5 }

/** Official direction + gap for one turn, as a unit vector and a
    target edge gap. Compass degrees -> vector: 0=N is (0,-1), 90=E
    is (1,0) in y-down screen coordinates. Undefined when the
    circuit has no LABEL_DIR entry (none of the 24). */
function officialFor(circuit: string | undefined, turn: number): { dx: number; dy: number; gap: number } | undefined {
  const e = circuit ? LABEL_DIR[circuit]?.[turn] : undefined
  if (!e) return undefined
  const r = (e.dir * Math.PI) / 180
  return { dx: Math.sin(r), dy: -Math.cos(r), gap: GAP_EDGE[e.gap] }
}

/** Official direction + gap for a sub-turn marker (Madrid 5A/20A). */
function officialSubFor(circuit: string | undefined, text: string): { dx: number; dy: number; gap: number } | undefined {
  const e = circuit ? SUB_TURN_DIR[circuit]?.[text] : undefined
  if (!e) return undefined
  const r = (e.dir * Math.PI) / 180
  return { dx: Math.sin(r), dy: -Math.cos(r), gap: GAP_EDGE[e.gap] }
}

/** Sub-turn markers (Madrid only). The official F1 map prints 24
    numbered markers for 22 turns: 5A (the next dip/kink east of T5
    on the top straight) and 20A (bottom of the final U-turn).
    Arc fractions sit between the neighbouring turns (T5 0.305 /
    T6 0.323, T20 0.906 / T21 0.935). Rendered like the other badges
    ("5A"/"20A") but NOT counted in the 22-turn total — TURN_FRACS
    and tracks2027.ts `turns: 22` stay unchanged. Placed after the
    main labels so the 1..22 layout is untouched; kept in a separate
    array so the START-repair pass (which indexes the main anchors)
    never touches them. */
const SUB_TURNS: Record<string, { frac: number; text: string }[]> = {
  Madrid: [
    { frac: 0.314, text: '5A' },
    { frac: 0.92, text: '20A' },
  ],
}

/** Turn anchors from the explicit v3 fractions (TURN_FRACS): the
    point on the trace at each turn's arc fraction, in lap order,
    with the outward vector from the nearest trace vertex (falling
    back to the perpendicular away from the centroid where the
    nearest vertex is nearly straight). Replaces the curvature
    heuristic, which misnumbered turns. */
function explicitAnchors(pts: Pt[], fracs: number[]): Anchor[] {
  const n = pts.length
  if (fracs.length === 0 || n < 3) return []
  const { cum, total } = arcTable(pts)
  const centroid = { x: pts.reduce((s, p) => s + p.x, 0) / n, y: pts.reduce((s, p) => s + p.y, 0) / n }
  return fracs.map((f) => {
    const s = f * total
    const { p, u } = pointAtArc(pts, cum, total, s)
    let bi = 0, bd = Infinity
    for (let i = 0; i < n; i++) {
      let d = Math.abs(cum[i]! - s)
      if (d > total / 2) d = total - d
      if (d < bd) { bd = d; bi = i }
    }
    const p0 = pts[(bi - 1 + n) % n]!, c0 = pts[bi]!, q0 = pts[(bi + 1) % n]!
    const v1 = unit(c0.x - p0.x, c0.y - p0.y), v2 = unit(q0.x - c0.x, q0.y - c0.y)
    const turn = Math.abs((Math.atan2(v1.x * v2.y - v1.y * v2.x, v1.x * v2.x + v1.y * v2.y) * 180) / Math.PI)
    let out = vertexOut(pts, bi)
    if (turn < 15) {
      const perp = { x: -u.y, y: u.x }
      const dx = p.x - centroid.x, dy = p.y - centroid.y
      out = perp.x * dx + perp.y * dy >= 0 ? perp : { x: -perp.x, y: -perp.y }
    }
    return { p, out }
  })
}

/** Turn anchors: points on the trace where the T1..Tn labels sit, in
    lap order from the start line, each with its outward vector.
    Candidates are trace vertices with a real direction change
    (|turning angle| >= 15°), excluding the start point. Adjacent
    candidates that belong to one corner are proximity-merged
    (closest arc gap first, keeping the stronger vertex) down to the
    official count. Where the trace is too coarse for the official
    count (Jeddah/Baku/Vegas), the longest arc gaps are split at
    their midpoints. */
/** v2 curvature heuristic — kept only as a fallback for circuits
    with no TURN_FRACS entry (none of the 24). The v3 path uses
    explicitAnchors above. */
function curvatureAnchors(pts: Pt[], turns: number): Anchor[] {
  const n = pts.length
  if (turns <= 0 || n < 3) return []
  const ang: number[] = []
  for (let i = 0; i < n; i++) {
    const p = pts[(i - 1 + n) % n]!
    const c = pts[i]!
    const q = pts[(i + 1) % n]!
    const v1x = c.x - p.x, v1y = c.y - p.y, v2x = q.x - c.x, v2y = q.y - c.y
    ang.push((Math.atan2(v1x * v2y - v1y * v2x, v1x * v2x + v1y * v2y) * 180) / Math.PI)
  }
  const cum: number[] = [0]
  for (let i = 0; i < n; i++) {
    const a = pts[i]!
    const b = pts[(i + 1) % n]!
    cum.push(cum[i]! + Math.hypot(b.x - a.x, b.y - a.y))
  }
  const total = cum[n]!
  const centroid = { x: pts.reduce((s, p) => s + p.x, 0) / n, y: pts.reduce((s, p) => s + p.y, 0) / n }
  const gap = (a: number, b: number) => {
    let d = cum[b]! - cum[a]!
    if (d < 0) d += total
    return d
  }
  /** Point + tangent at arc length s (wraps around the lap). */
  const segAtArc = (s: number): { p: Pt; u: Pt } => {
    const t = ((s % total) + total) % total
    for (let i = 0; i < n; i++) {
      if (t >= cum[i]! && t <= cum[i + 1]!) {
        const a = pts[i]!
        const b = pts[(i + 1) % n]!
        const len = cum[i + 1]! - cum[i]!
        const f = len === 0 ? 0 : (t - cum[i]!) / len
        return { p: { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }, u: unit(b.x - a.x, b.y - a.y) }
      }
    }
    return { p: pts[0]!, u: unit(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y) }
  }
  /** Outward at a split-fill point: perpendicular to the tangent,
      pointing away from the track centroid (outside the loop). */
  const midOut = (p: Pt, u: Pt): Pt => {
    const perp = { x: -u.y, y: u.x }
    const dx = p.x - centroid.x
    const dy = p.y - centroid.y
    return perp.x * dx + perp.y * dy >= 0 ? perp : { x: -perp.x, y: -perp.y }
  }
  let cand = pts.map((_, i) => i).filter((i) => i !== 0 && Math.abs(ang[i]!) >= 15)
    .map((i) => ({ i, s: cum[i]!, out: vertexOut(pts, i) }))
  let guard = 0
  while (cand.length > turns && cand.length > 1 && guard++ < 200) {
    let bi = -1, bg = Infinity
    for (let i = 0; i < cand.length; i++) {
      const g = gap(cand[i]!.i, cand[(i + 1) % cand.length]!.i)
      if (g < bg) { bg = g; bi = i }
    }
    const a = cand[bi]!
    const b = cand[(bi + 1) % cand.length]!
    const keep = Math.abs(ang[a.i]!) >= Math.abs(ang[b.i]!) ? a : b
    // Remove the loser (not the keeper): splice the loser's index.
    if (keep === a) cand.splice((bi + 1) % cand.length, 1)
    else cand.splice(bi, 1)
  }
  let sList = cand.map((c) => ({ s: c.s, out: c.out }))
  if (sList.length === 0) {
    // Degenerate trace with no corner vertices: spread evenly.
    return Array.from({ length: turns }, (_, k) => {
      const { p, u } = segAtArc(((k + 0.5) * total) / turns)
      return { p, out: midOut(p, u) }
    })
  }
  guard = 0
  while (sList.length < turns && guard++ < 100) {
    let bi = -1, bg = -1
    for (let i = 0; i < sList.length; i++) {
      const a = sList[i]!.s
      const b = sList[(i + 1) % sList.length]!.s
      let g = b - a
      if (g < 0) g += total
      if (g > bg) { bg = g; bi = i }
    }
    const a = sList[bi]!
    let mid = a.s + bg / 2
    if (mid >= total) mid -= total
    const { p, u } = segAtArc(mid)
    sList.push({ s: mid, out: midOut(p, u) })
    sList.sort((x, y) => x.s - y.s)
  }
  sList.sort((x, y) => x.s - y.s)
  return sList.map(({ s, out }) => ({ p: segAtArc(s).p, out }))
}

/** Arc-length samples of the closed polyline (for label-to-path
    distance). 240 samples is plenty at this scale. */
function samplePolyline(pts: Pt[], count = 240): Pt[] {
  const cum: number[] = [0]
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!
    const b = pts[(i + 1) % pts.length]!
    cum.push(cum[i]! + Math.hypot(b.x - a.x, b.y - a.y))
  }
  const total = cum[pts.length]!
  const out: Pt[] = []
  for (let k = 0; k < count; k++) {
    const t = (total * k) / count
    for (let i = 0; i < pts.length; i++) {
      if (t >= cum[i]! && t <= cum[i + 1]!) {
        const a = pts[i]!
        const b = pts[(i + 1) % pts.length]!
        const len = cum[i + 1]! - cum[i]!
        const f = len === 0 ? 0 : (t - cum[i]!) / len
        out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f })
        break
      }
    }
  }
  return out
}

/** Min distance from a point to the drawn polyline (closed). Used to
    prefer label spots that hug the track when several clean spots
    exist at the same radius. */
function distToPath(p: Pt, drawn: Pt[]): number {
  let m = Infinity
  for (let i = 0; i < drawn.length; i++) {
    const a = drawn[i]!
    const b = drawn[(i + 1) % drawn.length]!
    const vx = b.x - a.x, vy = b.y - a.y
    const wx = p.x - a.x, wy = p.y - a.y
    const len2 = vx * vx + vy * vy
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2))
    const dx = wx - t * vx, dy = wy - t * vy
    const d = Math.hypot(dx, dy)
    if (d < m) m = d
  }
  return m
}

type Rect = [number, number, number, number]

/** Turn-label text box (Titillium Web bold). Calibrated
    against rendered sizes with ~30% safety (see turnLabelBox), so
    the collision check matches the rendered box — an underestimate
    let Jeddah's T24/T25/T26 and Monaco's T11/T12 overlap on screen,
    while the old 0.70em estimate was ~70% too wide and starved the
    placement search. Font size scales with density: 27+ turns → 2.2,
    20+ → 2.5, 18+ → 2.8, else 3.4. Badges were shrunk ~20% (user
    request, 2026-12-01: smaller number + circle, still readable at
    390px phone width) — the dense tiers shrink least, because
    Jeddah's digits are already at the readability floor. */
/** Turn-number font size (official-style pass): one size for every
    circuit. The official maps print all badges at the same size;
    the old density scaling (2.2-3.4) made sparse-circuit badges
    ~40% larger than the official proportion. 2.2 is the legibility
    floor on a phone-width render (the size Jeddah's 27 badges
    already used) - the true official ratio (~0.85x the track band)
    would need ~1.3 and is unreadable at this size. Badge diameter
    is 1.25x/1.65x this + BADGE_HALO. */
const TURN_FS = 2.2
/** Halo margin around the drawn circle, in viewBox units: the
    collision box is the circle's bounding square plus this halo, so
    the check matches the drawn badge. Kept in one place — the render
    below subtracts the same halo to get the circle radius. */
const BADGE_HALO = 0.8
/** Diameter of a turn-number circle (v3: numbers sit in small
    circles like the official F1 map, not bare "T1" text). The box
    is the circle's bounding square plus the halo margin, so the
    collision check matches the drawn badge. `text` is just the
    number ("1".."27"). Kept tight — Jeddah's 27 circles only pack
    if the badge hugs the number. Factors shrunk with the 2026-12-01
    badge resize (1.35/1.75 → 1.25/1.65): the digit keeps ~0.3em of
    air on each side, no less, or the number touches the ring. */
function turnCircleD(text: string, fs: number): number {
  return (text.length === 1 ? 1.25 : 1.65) * fs + BADGE_HALO
}
function turnLabelBox(cx: number, cy: number, text: string, fs: number): Rect {
  const d = turnCircleD(text, fs)
  return [cx - d / 2, cy - d / 2, cx + d / 2, cy + d / 2]
}

function rectsOverlap(a: Rect, b: Rect, m = 0.5): boolean {
  return a[0] - m < b[2] && b[0] - m < a[2] && a[1] - m < b[3] && b[1] - m < a[3]
}


/** Place one turn label next to its anchor — exactly beside its own
    corner, on the side the official F1 map puts it (LABEL_DIR).
    Candidates are generated along the corner's outward bisector at
    small near-edge gaps first (the label's near edge tucks right
    against the line at the apex), then the 48 directions at fixed
    radii as fallback. Every candidate is scored globally (not
    radius-ordered first-clean-wins): a clean spot touches neither
    the track nor a placed label; the score pulls the label tight to
    the line (rect-to-path distance) and to the anchor, penalises the
    inside of the corner so a label never lands across the line from
    its turn, and — when `official` is given — penalises deviation
    from the official direction (14 per radian), so the official side
    wins whenever it is clean. Spots that would expand the viewBox
    more than LABEL_EXPANSION_CAP past the track bounds are rejected
    outright. Always returns a spot (worst case the least-bad one, or
    centered on the anchor) — a missing label would break the
    T1..Tn sequence. */
const LABEL_EXPANSION_CAP = 10
function placeTurnLabel(
  anchor: Anchor,
  text: string,
  drawn: Pt[],
  samples: Pt[],
  placed: Rect[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  fs: number,
  radii: number[] = [2.6, 3.2, 4, 5, 6.2, 8],
  cap: number = LABEL_EXPANSION_CAP,
  /** Weight of the label-centre-to-path distance in the score (0 =
      off). Only the post-START repair uses it: when a label must
      escape far from its anchor, prefer the spot that stays closest
      to the line (e.g. along the straight) over one floating in the
      infield. */
  pathWeight = 0,
  /** Score weights. sideWeight prices landing across the line from
      the anchor's outward side; expansionWeight prices growing the
      viewBox past the track bounds. */
  sideWeight = 10,
  expansionWeight = 8,
  /** Official-map direction for this turn (LABEL_DIR via
      officialFor): a unit vector + target edge gap. Candidates off
      that direction pay 14 per radian of deviation, so the official
      side wins whenever it is clean; a track hit (100) or an
      overlap (50) still outvotes it. Candidates near the official
      direction also pay for missing the official gap. */
  official?: { dx: number; dy: number; gap: number },
): { x: number; y: number; rect: Rect } {
  // Label box dims: the v3 number circle's bounding square.
  const d = turnCircleD(text, fs)
  const hw = d / 2
  const hh = d / 2
  // Support function of the axis-aligned box: how far the centre
  // must sit along a direction for the near edge to reach a gap.
  const halfExtent = (dx: number, dy: number) => hw * Math.abs(dx) + hh * Math.abs(dy)
  // Min distance from the box to the drawn line (0 = touching).
  const rectDist = (rect: Rect) => {
    let m = Infinity
    for (const s of samples) {
      const dx = Math.max(rect[0] - s.x, 0, s.x - rect[2])
      const dy = Math.max(rect[1] - s.y, 0, s.y - rect[3])
      const d = Math.hypot(dx, dy)
      if (d < m) m = d
      if (m === 0) break
    }
    return m
  }
  const candidates: { x: number; y: number }[] = []
  // Bisector first: near-edge gaps of 0.6/1.2/2.5/4 from the apex.
  for (const gap of [0.6, 1.2, 2.5, 4]) {
    const D = halfExtent(anchor.out.x, anchor.out.y) + gap
    candidates.push({ x: anchor.p.x + anchor.out.x * D, y: anchor.p.y + anchor.out.y * D })
  }
  // 48 directions (7.5° steps): dense corners need the slots between
  // the 24 old slots (Bahrain T2/T9, Suzuka S-curves, Jeddah's west
  // cluster), and finer radii let a label land just outside the line
  // instead of being flung to the 8-unit ring.
  for (const D of radii) {
    for (let k = 0; k < 48; k++) {
      const a = (k * Math.PI) / 24
      candidates.push({ x: anchor.p.x + Math.cos(a) * D, y: anchor.p.y + Math.sin(a) * D })
    }
  }
  let bestClean: { x: number; y: number; rect: Rect; score: number } | null = null
  let fallback: { x: number; y: number; rect: Rect; score: number } | null = null
  for (const { x: cx, y: cy } of candidates) {
    const rect: Rect = [cx - hw, cy - hh, cx + hw, cy + hh]
    const expansion = Math.max(0, bounds.minX - rect[0], rect[2] - bounds.maxX, bounds.minY - rect[1], rect[3] - bounds.maxY)
    if (expansion > cap) continue
    let hits = 0
    for (let i = 0; i < drawn.length; i++) {
      const a = drawn[i]!
      const b = drawn[(i + 1) % drawn.length]!
      // 0.5 margin: the halo is ~0.55, so a 0.6 gap reads as attached
      // without the box touching the line. (The old 1.0 margin pushed
      // every label ~1 unit further out for no visual gain.)
      if (segHitsRect(a, b, rect[0] - 0.5, rect[1] - 0.5, rect[2] + 0.5, rect[3] + 0.5)) hits++
    }
    const overlap = placed.some((r) => rectsOverlap(rect, r)) ? 1 : 0
    const rd = rectDist(rect)
    // Official "touching"/"tight" badges (Jeddah's dark badges, and a
    // few others) sit ON or just off the line on the official map — a
    // badge that touches the track is correct there, not a collision.
    // When the official gap is ≤0.75, track hits do not count against
    // the spot; without this the placer flees the line and the numbers
    // float 4–6 units from their own corners (Jeddah T01/T06/T09/T11/
    // T18/T22 before this fix). Overlaps with other labels still count.
    const allowTouch = official !== undefined && official.gap <= 0.75
    const effHits = allowTouch ? 0 : hits
    const vdx = cx - anchor.p.x
    const vdy = cy - anchor.p.y
    const cd = Math.hypot(vdx, vdy)
    // Inside of the corner (across the line from the apex): costs
    // sideWeight — worth it only when the outside is much farther
    // away (a far-outside label reads worse than an adjacent inside
    // one; the hairpin arms leave no outside room at all).
    const side = (vdx * anchor.out.x + vdy * anchor.out.y) / (cd || 1) < -0.1 ? 1 : 0
    const pathDist = pathWeight > 0 ? distToPath({ x: cx, y: cy }, drawn) : 0
    // Official direction (LABEL_DIR): deviation costs 14 per radian.
    // Near the official direction the official gap also matters —
    // a "near" badge must not collapse onto the line just because
    // the tighter spot scores a little better on distance.
    let dirPenalty = 0
    if (official) {
      const ang = Math.abs(Math.atan2(vdy * official.dx - vdx * official.dy, vdx * official.dx + vdy * official.dy))
      dirPenalty = ang * 14
      if (ang < 0.5) {
        const targetCd = halfExtent(official.dx, official.dy) + official.gap
        dirPenalty += Math.abs(cd - targetCd) * 1.5
      }
    }
    const score = effHits * 100 + overlap * 50 + expansion * expansionWeight + rd * 3 + cd * 3.5 + side * sideWeight + pathDist * pathWeight + dirPenalty
    const spot = { x: cx, y: cy, rect, score }
    if (!fallback || score < fallback.score) fallback = spot
    if (effHits === 0 && overlap === 0 && (!bestClean || score < bestClean.score)) bestClean = spot
  }
  return bestClean ?? fallback ?? { x: anchor.p.x, y: anchor.p.y, rect: [anchor.p.x - hw, anchor.p.y - hh, anchor.p.x + hw, anchor.p.y + hh] }
}

type Spot = { x: number; y: number; rect: Rect }

/** Min distance from a rect to the path samples (0 = touching). */
function rectToSamplesDist(rect: Rect, samples: Pt[]): number {
  let m = Infinity
  for (const s of samples) {
    const dx = Math.max(rect[0] - s.x, 0, s.x - rect[2])
    const dy = Math.max(rect[1] - s.y, 0, s.y - rect[3])
    const d = Math.hypot(dx, dy)
    if (d < m) m = d
    if (m === 0) break
  }
  return m
}

/** Count an anchor's clean tight spots (for most-constrained-first
    ordering). Track + already-placed rects only. */
function tightCount(
  a: Anchor,
  drawn: Pt[],
  basePlaced: Rect[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  turnFs: number,
): number {
  // Worst-case circle box (2-digit number, e.g. "27").
  const d = turnCircleD('27', turnFs)
  const hw = d / 2
  const hh = d / 2
  const halfExtent = (dx: number, dy: number) => hw * Math.abs(dx) + hh * Math.abs(dy)
  const cands: { x: number; y: number }[] = []
  for (const gap of [0.6, 1.2, 2.5]) {
    const D = halfExtent(a.out.x, a.out.y) + gap
    cands.push({ x: a.p.x + a.out.x * D, y: a.p.y + a.out.y * D })
  }
  for (const D of [2.4, 3.6]) {
    for (let k = 0; k < 24; k++) {
      const ang = (k * Math.PI) / 12
      cands.push({ x: a.p.x + Math.cos(ang) * D, y: a.p.y + Math.sin(ang) * D })
    }
  }
  let n = 0
  for (const { x: cx, y: cy } of cands) {
    const rect: Rect = [cx - hw, cy - hh, cx + hw, cy + hh]
    const expansion = Math.max(0, bounds.minX - rect[0], rect[2] - bounds.maxX, bounds.minY - rect[1], rect[3] - bounds.maxY)
    if (expansion > LABEL_EXPANSION_CAP) continue
    let hits = 0
    for (let i = 0; i < drawn.length; i++) {
      const s1 = drawn[i]!
      const s2 = drawn[(i + 1) % drawn.length]!
      if (segHitsRect(s1, s2, rect[0] - 0.5, rect[1] - 0.5, rect[2] + 0.5, rect[3] + 0.5)) { hits++; break }
    }
    if (hits === 0 && !basePlaced.some((r) => rectsOverlap(rect, r))) n++
  }
  return n
}

/** Place all turn labels for one placement order and score the
    finished layout (score is currently unused — a multi-order search
    was tried and the single most-constrained-first order won; the
    scoring is kept so the search can be re-enabled if the packing
    changes). Score = sum of per-label (rect-to-path * 3 +
    centre-to-anchor * 2 + inside-side * 10) plus heavy penalties
    for detached labels (rd > 3: +1000 each — the user sees the worst
    labels, not the average), far labels (cd > 8) and any
    overlapping pair. */
function placeAllTurns(
  anchors: Anchor[],
  drawn: Pt[],
  samples: Pt[],
  basePlaced: Rect[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  turnFs: number,
  order: number[],
  sideWeight = 10,
  expansionWeight = 8,
  circuit?: string,
  /** Jeddah's official map prints zero-padded numbers ("01"–"27");
      the label text (and its box) must match the drawn badge. */
  zeroPad = false,
): { spots: Spot[]; score: number } {
  const placed: Rect[] = [...basePlaced]
  const spots: Spot[] = new Array(anchors.length)
  const labelText = (k: number) => (zeroPad ? `${k + 1}`.padStart(2, '0') : `${k + 1}`)
  for (const k of order) {
    const spot = placeTurnLabel(anchors[k]!, labelText(k), drawn, samples, placed, bounds, turnFs, undefined, undefined, 0, sideWeight, expansionWeight, officialFor(circuit, k + 1))
    spots[k] = spot
    placed.push(spot.rect)
  }
  // Repair: re-place any label that still overlaps, at larger radii,
  // until it clears or no move improves it.
  for (let pass = 0; pass < 6; pass++) {
    let moved = false
    for (let k = 0; k < spots.length; k++) {
      const spot = spots[k]!
      const others = placed.filter((r) => r !== spot.rect)
      const overlapNow = others.filter((r) => rectsOverlap(spot.rect, r)).length
      if (overlapNow === 0) continue
      const next = placeTurnLabel(anchors[k]!, labelText(k), drawn, samples, others, bounds, turnFs, [3, 4.5, 6, 8, 11, 14], 14, 0, sideWeight, expansionWeight, officialFor(circuit, k + 1))
      const overlapNext = others.filter((r) => rectsOverlap(next.rect, r)).length
      if (overlapNext < overlapNow) {
        placed[placed.indexOf(spot.rect)] = next.rect
        spots[k] = next
        moved = true
      }
    }
    if (!moved) break
  }
  // Tightening: re-place each label (farthest first) against the
  // settled layout and keep the move when the new spot is clean and
  // strictly tighter — spots freed by earlier moves get reclaimed.
  const rectHits = (rect: Rect): number => {
    let hits = 0
    for (let i = 0; i < drawn.length; i++) {
      const a = drawn[i]!
      const b = drawn[(i + 1) % drawn.length]!
      if (segHitsRect(a, b, rect[0] - 0.5, rect[1] - 0.5, rect[2] + 0.5, rect[3] + 0.5)) hits++
    }
    return hits
  }
  for (let pass = 0; pass < 3; pass++) {
    let moved = false
    const tightOrder = spots.map((_, k) => k).sort((a, b) => {
      const da = Math.hypot(spots[a]!.x - anchors[a]!.p.x, spots[a]!.y - anchors[a]!.p.y)
      const db = Math.hypot(spots[b]!.x - anchors[b]!.p.x, spots[b]!.y - anchors[b]!.p.y)
      return db - da
    })
    for (const k of tightOrder) {
      const spot = spots[k]!
      const others = placed.filter((r) => r !== spot.rect)
      const cdNow = Math.hypot(spot.x - anchors[k]!.p.x, spot.y - anchors[k]!.p.y)
      const next = placeTurnLabel(anchors[k]!, labelText(k), drawn, samples, others, bounds, turnFs, undefined, undefined, 0, sideWeight, expansionWeight, officialFor(circuit, k + 1))
      const cdNext = Math.hypot(next.x - anchors[k]!.p.x, next.y - anchors[k]!.p.y)
      const overlapNext = others.filter((r) => rectsOverlap(next.rect, r)).length
      if (rectHits(next.rect) === 0 && overlapNext === 0 && cdNext < cdNow - 0.5) {
        placed[placed.indexOf(spot.rect)] = next.rect
        spots[k] = next
        moved = true
      }
    }
    if (!moved) break
  }
  let score = 0
  for (let k = 0; k < spots.length; k++) {
    const s = spots[k]!
    const a = anchors[k]!
    const rd = rectToSamplesDist(s.rect, samples)
    const cd = Math.hypot(s.x - a.p.x, s.y - a.p.y)
    const side = ((s.x - a.p.x) * a.out.x + (s.y - a.p.y) * a.out.y) / (cd || 1) < -0.1 ? 1 : 0
    score += rd * 3 + cd * 2 + side * sideWeight
    if (rd > 3) score += 1000
    if (cd > 8) score += 300
  }
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length; j++) {
      if (rectsOverlap(spots[i]!.rect, spots[j]!.rect)) score += 500
    }
  }
  return { spots, score }
}

function pointsToD(pts: Pt[]): string {
  const r = (n: number) => Math.round(n * 10) / 10
  return `M ${r(pts[0]!.x)} ${r(pts[0]!.y)}` + pts.slice(1).map((p) => ` L ${r(p.x)} ${r(p.y)}`).join('') + ' Z'
}

/** START label: small red text (fontSize 4.5) right next to the dot.
    Same clean-first placement as the turn labels: closest radius
    with a spot clear of the track wins, expansion capped so the
    viewBox never balloons for the label. Centered text. The score
    also prefers the direction that tucks the label's near edge
    closest to the dot (the wide label's long side toward the dot
    reads as attached). */
const START_FS = 4.0
function startLabelBox(cx: number, cy: number): Rect {
  // Calibrated like turnLabelBox: "START" renders ~14.2×5.5 at fs 4.5.
  const w = 5 * (START_FS * 0.62 + 0.25) + 1.2
  const h = START_FS * 1.3 + 1.0
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
}
function placeStartLabel(
  dot: Pt,
  drawn: Pt[],
  placed: Rect[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  dotR = 2,
  /** Near-edge gaps from the dot's circle, as for the turn labels:
      the box's support extent plus the gap is the centre distance,
      so a wide label drops below/above the dot instead of straddling
      it. */
  gaps: number[] = [0.6, 1.4, 2.6, 4],
): { x: number; y: number; rect: Rect } {
  // 24 directions: the clear side is often between the 12 cardinal
  // ones (Monaco's is due east into the infield, ~13 units out).
  const dirs: [number, number][] = []
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12
    dirs.push([Math.cos(a), Math.sin(a)])
  }
  const box = startLabelBox(0, 0)
  const hw = (box[2] - box[0]) / 2
  const hh = (box[3] - box[1]) / 2
  let fallback: { x: number; y: number; rect: Rect; score: number } | null = null
  let bestClean: { x: number; y: number; rect: Rect; score: number } | null = null
  for (const gap of gaps) {
    for (const [dx, dy] of dirs) {
      const D = hw * Math.abs(dx) + hh * Math.abs(dy) + dotR + gap
      const cx = dot.x + dx * D
      const cy = dot.y + dy * D
      const rect = startLabelBox(cx, cy)
      const expansion = Math.max(0, bounds.minX - rect[0], rect[2] - bounds.maxX, bounds.minY - rect[1], rect[3] - bounds.maxY)
      if (expansion > 8) continue
      let hits = 0
      for (let i = 0; i < drawn.length; i++) {
        const a = drawn[i]!
        const b = drawn[(i + 1) % drawn.length]!
        if (segHitsRect(a, b, rect[0] - 1, rect[1] - 1, rect[2] + 1, rect[3] + 1)) hits++
      }
      // Placed after the turn labels: never cover one. The dot is
      // cleared by construction (support extent + dotR).
      const overlap = placed.some((r) => rectsOverlap(rect, r)) ? 1 : 0
      // Closeness beats the line: START sits right at the dot even
      // when it grazes the track (it has a halo). Covering a badge
      // is the only real failure — 200 — and the repair pass moves
      // the badge if it still happens.
      const score = hits * 4 + overlap * 200 + expansion * 10 + D * 2
      if (!fallback || score < fallback.score) fallback = { x: cx, y: cy, rect, score }
      if (overlap === 0 && (!bestClean || score < bestClean.score)) bestClean = { x: cx, y: cy, rect, score }
    }
  }
  return bestClean ?? fallback ?? { x: dot.x, y: dot.y - 8, rect: startLabelBox(dot.x, dot.y - 8) }
}

function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const d1 = (d.x - c.x) * (a.y - c.y) - (d.y - c.y) * (a.x - c.x)
  const d2 = (d.x - c.x) * (b.y - c.y) - (d.y - c.y) * (b.x - c.x)
  const d3 = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  const d4 = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

/** Does segment a–b touch the rectangle (expanded by margin)? */
function segHitsRect(a: Pt, b: Pt, rx0: number, ry0: number, rx1: number, ry1: number): boolean {
  const inside = (p: Pt) => p.x >= rx0 && p.x <= rx1 && p.y >= ry0 && p.y <= ry1
  if (inside(a) || inside(b)) return true
  const edges: [Pt, Pt][] = [
    [{ x: rx0, y: ry0 }, { x: rx1, y: ry0 }],
    [{ x: rx1, y: ry0 }, { x: rx1, y: ry1 }],
    [{ x: rx1, y: ry1 }, { x: rx0, y: ry1 }],
    [{ x: rx0, y: ry1 }, { x: rx0, y: ry0 }],
  ]
  return edges.some(([c, d]) => segmentsIntersect(a, b, c, d))
}

/** Mid-arc fraction between f0 and f1 going forward (wraps). */
function midArc(f0: number, f1: number): number {
  let d = f1 - f0
  if (d <= 0) d += 1
  return (((f0 + d / 2) % 1) + 1) % 1
}

/** Sector label ("S1"/"S2"/"S3") at a sector's mid-arc point, in the
    sector's colour with a dark halo. Tries the outward direction
    (away from the track centroid) first, then 8 directions at a few
    radii; returns the first spot clear of the track and of placed
    labels. Detail view only. */
const SECTOR_FS = 4
function sectorLabelBox(cx: number, cy: number): Rect {
  const w = 2 * (SECTOR_FS * 0.62 + 0.25) + 1.2
  const h = SECTOR_FS * 1.3 + 1.0
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
}
function placeSectorLabel(
  mid: Pt,
  out: Pt,
  drawn: Pt[],
  placed: Rect[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
): { x: number; y: number; rect: Rect } {
  const cands: { x: number; y: number }[] = []
  for (const D of [6, 9, 12, 15, 18]) cands.push({ x: mid.x + out.x * D, y: mid.y + out.y * D })
  for (const D of [8, 11, 14]) {
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12
      cands.push({ x: mid.x + Math.cos(a) * D, y: mid.y + Math.sin(a) * D })
    }
  }
  let fallback: { x: number; y: number; rect: Rect; score: number } | null = null
  for (const { x: cx, y: cy } of cands) {
    const rect = sectorLabelBox(cx, cy)
    const expansion = Math.max(0, bounds.minX - rect[0], rect[2] - bounds.maxX, bounds.minY - rect[1], rect[3] - bounds.maxY)
    if (expansion > 10) continue
    let hits = 0
    for (let i = 0; i < drawn.length; i++) {
      const a = drawn[i]!
      const b = drawn[(i + 1) % drawn.length]!
      if (segHitsRect(a, b, rect[0] - 0.5, rect[1] - 0.5, rect[2] + 0.5, rect[3] + 0.5)) { hits++; break }
    }
    const overlap = placed.some((r) => rectsOverlap(rect, r)) ? 1 : 0
    const cd = Math.hypot(cx - mid.x, cy - mid.y)
    const score = hits * 100 + overlap * 50 + expansion * 8 + cd * 2
    const spot = { x: cx, y: cy, rect, score }
    if (!fallback || score < fallback.score) fallback = spot
    if (hits === 0 && overlap === 0) return spot
  }
  return fallback ?? { x: mid.x + out.x * 6, y: mid.y + out.y * 6, rect: sectorLabelBox(mid.x + out.x * 6, mid.y + out.y * 6) }
}

/** Raw verified trace path for a circuit (0–100 viewBox space), for
    ghost/decorative use — a single stroke, no sectors, no labels, no
    START dot. The string is already an SVG path (`M … Z`). */
export function trackOutlinePath(circuit: string): string | null {
  return OUTLINES[circuit] ?? null
}

/** Tight viewBox around a circuit's verified trace (0–100 space),
    padded by 2 units — pairs with trackOutlinePath so a ghost svg
    sizes to the trace instead of the square 0 0 100 100 box (whose
    empty bands would overflow a short hero card). */
export function trackOutlineViewBox(circuit: string): string {
  const pts = parsePolyline(OUTLINES[circuit] ?? FALLBACK)
  if (!pts) return '0 0 100 100'
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const p of pts) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  const pad = 2
  const x = Math.max(0, Math.floor(minX - pad))
  const y = Math.max(0, Math.floor(minY - pad))
  const w = Math.ceil(maxX + pad) - x
  const h = Math.ceil(maxY + pad) - y
  return `${x} ${y} ${w} ${h}`
}

export function TrackOutline({ circuit, showStart = false, showTurns = false, turns = 0, className = 'h-11 w-11', strokeWidth = 5 }: {
  /** Must match the `circuit` field in season2027.ts. */
  circuit: string
  /** Weekend detail only: mark the start/finish point on the outline. */
  showStart?: boolean
  /** Weekend detail only: label every turn T1..Tn on the track. */
  showTurns?: boolean
  /** Official turn count for the turn labels. */
  turns?: number
  className?: string
  /** Line weight in viewBox units (detail view passes the per-circuit
      DETAIL_STROKE value; list thumbnails use the default). */
  strokeWidth?: number
}) {
  const d = OUTLINES[circuit] ?? FALLBACK
  let pts = parsePolyline(d)
  // Las Vegas: the trace runs the wrong way round — reverse it at
  // load (origin kept) so TURN_FRACS / SECTOR_ENDS / START_FRAC,
  // which are already in the reversed frame, line up.
  if (pts && REVERSED_TRACE.has(circuit)) pts = [pts[0]!, ...pts.slice(1).reverse()]
  const fracs = TURN_FRACS[circuit]
  const sectorEnds = SECTOR_ENDS[circuit]
  const startFrac = START_FRAC[circuit]
  const turnCount = fracs ? fracs.length : turns
  const rawD = pts ? pointsToD(pts) : d
  // START sits at the start/finish line (START_FRAC), NOT at the
  // trace origin — the origin is mid-straight on some circuits and
  // nowhere near the line on others (Melbourne, Singapore, Vegas).
  const start = showStart && pts && startFrac !== undefined ? pointAtFrac(pts, startFrac) : null
  const turnFs = TURN_FS
  // Sector segments (detail + thumbnails): S1 [S/F, b1], S2 [b1, b2],
  // S3 [b2, S/F]. A circuit with no sector data keeps the single
  // white outline (never faked thirds).
  const sectorSegs: { d: string; color: string }[] = []
  if (pts && sectorEnds && startFrac !== undefined) {
    const bounds: [number, number][] = [
      [startFrac, sectorEnds[0]],
      [sectorEnds[0], sectorEnds[1]],
      [sectorEnds[1], startFrac],
    ]
    bounds.forEach(([f0, f1], i) => {
      sectorSegs.push({ d: pointsToOpenD(arcSlice(pts!, f0, f1)), color: SECTOR_COLORS[i]! })
    })
  }
  // The START dot scales with the line so it stays visible on the
  // thinnest tracks.
  const dotR = Math.min(2.8, Math.max(2.0, strokeWidth * 1.1))
  const r1 = (n: number) => Math.round(n * 10) / 10
  // Tight viewBox around the traced points, expanded to contain the
  // START label and turn labels when shown.
  let viewBox = '0 0 100 100'
  let label: { x: number; y: number } | null = null
  let startRect: Rect | null = null
  let turnLabels: { x: number; y: number; text: string; ax: number; ay: number; ox: number; oy: number; rect: Rect }[] = []
  // Sub-turn markers (Madrid 5A/20A) — rendered with the turn
  // labels but kept apart so the START-repair pass (which indexes
  // the main anchors) never touches them.
  let subTurnLabels: { x: number; y: number; text: string; ax: number; ay: number; ox: number; oy: number; rect: Rect }[] = []
  let sectorLabels: { x: number; y: number; text: string; color: string; rect: Rect }[] = []
  if (pts) {
    const drawn = pts
    const samples = samplePolyline(drawn)
    // Rects already occupied by labels (START first, then turns).
    const placed: Rect[] = []
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (const p of drawn) {
      if (p.x < minX) minX = p.x
      if (p.x > maxX) maxX = p.x
      if (p.y < minY) minY = p.y
      if (p.y > maxY) maxY = p.y
    }
    if (start) {
      // Reserve the dot itself so no turn label covers it. The START
      // text is placed after the turn labels (below) so it can dodge
      // them — the adjacent turn (Jeddah T27, Monaco T19) sits right
      // by the dot and took the same space when START went first.
      placed.push([start.x - dotR - 1, start.y - dotR - 1, start.x + dotR + 1, start.y + dotR + 1])
    }
    if (showTurns && turnCount > 0) {
      const anchors = fracs ? explicitAnchors(pts, fracs) : curvatureAnchors(pts, turns)
      const bounds = { minX, maxX, minY, maxY }
      // Try several placement orders and keep the best-scoring
      // layout (see placeAllTurns) — greedy packing strands a
      // different label under each order.
      const constrainedOrder = anchors.map((_, k) => k).sort((a, b) => tightCount(anchors[a]!, drawn, placed, bounds, turnFs) - tightCount(anchors[b]!, drawn, placed, bounds, turnFs) || a - b)
      // Single order: most-constrained first. A multi-order search
      // was tried (lap / reverse-lap as well) and did not beat it —
      // it traded fewer far labels for more marginal ones.
      const spots = placeAllTurns(anchors, drawn, samples, placed, bounds, turnFs, constrainedOrder, 10, 8, circuit, circuit === 'Jeddah').spots
      for (const spot of spots) placed.push(spot.rect)
      for (let k = 0; k < spots.length; k++) {
        const spot = spots[k]!
        const a = anchors[k]!
        // Anchor + outward vector ride along as data attributes so
        // the verify script can check side + adjacency per label.
        turnLabels.push({ x: spot.x, y: spot.y, text: circuit === 'Jeddah' ? `${k + 1}`.padStart(2, '0') : `${k + 1}`, ax: a.p.x, ay: a.p.y, ox: a.out.x, oy: a.out.y, rect: spot.rect })
        const [x0, y0, x1, y1] = spot.rect
        if (x0 < minX) minX = x0
        if (x1 > maxX) maxX = x1
        if (y0 < minY) minY = y0
        if (y1 > maxY) maxY = y1
      }
      // Sub-turn markers (Madrid 5A/20A): placed after the main
      // labels, against the settled rects, so they dodge the 1..22
      // badges, the sector labels and START. Same placer, same
      // badge style — only the text ("5A"/"20A") differs.
      const subTurns = SUB_TURNS[circuit]
      if (subTurns && subTurns.length > 0) {
        const subAnchors = explicitAnchors(pts, subTurns.map((s) => s.frac))
        for (let j = 0; j < subTurns.length; j++) {
          const st = subTurns[j]!
          // Official direction (SUB_TURN_DIR), same placer as the
          // main labels — no pins.
          const spot = placeTurnLabel(subAnchors[j]!, st.text, drawn, samples, placed, bounds, turnFs, undefined, undefined, 0, 10, 8, officialSubFor(circuit, st.text))
          placed.push(spot.rect)
          const a = subAnchors[j]!
          subTurnLabels.push({ x: spot.x, y: spot.y, text: st.text, ax: a.p.x, ay: a.p.y, ox: a.out.x, oy: a.out.y, rect: spot.rect })
          const [x0, y0, x1, y1] = spot.rect
          if (x0 < minX) minX = x0
          if (x1 > maxX) maxX = x1
          if (y0 < minY) minY = y0
          if (y1 > maxY) maxY = y1
        }
      }
    }
    // Sector labels S1/S2/S3 at each sector's mid-arc (detail view
    // only). Placed after the turn labels so they dodge them, before
    // START so START can dodge them.
    if (showTurns && sectorEnds && startFrac !== undefined) {
      const centroid = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length }
      const { cum, total } = arcTable(pts)
      const mids: [number, string][] = [
        [midArc(startFrac, sectorEnds[0]), 'S1'],
        [midArc(sectorEnds[0], sectorEnds[1]), 'S2'],
        [midArc(sectorEnds[1], startFrac), 'S3'],
      ]
      for (let i = 0; i < 3; i++) {
        const [f, text] = mids[i]!
        const { p, u } = pointAtArc(pts, cum, total, f * total)
        const perp = { x: -u.y, y: u.x }
        const dx = p.x - centroid.x, dy = p.y - centroid.y
        const out = perp.x * dx + perp.y * dy >= 0 ? perp : { x: -perp.x, y: -perp.y }
        const spot = placeSectorLabel(p, out, drawn, placed, { minX, maxX, minY, maxY })
        sectorLabels.push({ x: spot.x, y: spot.y, text, color: SECTOR_COLORS[i]!, rect: spot.rect })
        placed.push(spot.rect)
        const [sx0, sy0, sx1, sy1] = spot.rect
        if (sx0 < minX) minX = sx0
        if (sx1 > maxX) maxX = sx1
        if (sy0 < minY) minY = sy0
        if (sy1 > maxY) maxY = sy1
      }
    }
    if (start) {
      // Small red START label right next to the dot, on the clearest
      // side (clean-first search; never across the line, never over a
      // turn label). Placed last so it can dodge the turn labels.
      // The old big white label below the dot is gone.
      // placed[0] is the dot's own reservation; the label is meant to
      // sit beside the dot, so it is not an obstacle here (edgeGap
      // keeps the text off the circle).
      const spot = placeStartLabel(start, drawn, placed.slice(1), { minX, maxX, minY, maxY }, dotR)
      label = { x: spot.x, y: spot.y }
      startRect = spot.rect
      const [lx0, ly0, lx1, ly1] = spot.rect
      if (lx0 < minX) minX = lx0
      if (lx1 > maxX) maxX = lx1
      if (ly0 < minY) minY = ly0
      if (ly1 > maxY) maxY = ly1
      placed.push(spot.rect)
    }
    // Final repair: START was placed after the turns, so a turn label
    // can still collide with it (the adjacent turn sits right by the
    // dot — Jeddah T27). Move any such label clear of START. Anchors
    // are recomputed (explicitAnchors is pure/deterministic); placed[0]
    // is the dot rect, so turn k's rect is at placed[1 + k].
    if (start && startRect && showTurns && turnCount > 0) {
      const anchors = fracs ? explicitAnchors(pts, fracs) : curvatureAnchors(pts, turns)
      for (let pass = 0; pass < 3; pass++) {
        let moved = false
        for (let k = 0; k < turnLabels.length; k++) {
          const cur = turnLabels[k]!
          const curRect = turnLabelBox(cur.x, cur.y, cur.text, turnFs)
          if (!rectsOverlap(curRect, startRect)) continue
          const others = placed.filter((r) => r !== cur.rect)
          // Extended radii + path-distance preference: the turn next
          // to the start line (Jeddah T27, anchor 0.6 units from the
          // dot) has NO clean spot within 14 units — the straight
          // passes through every candidate — so it must escape
          // further out, along the straight rather than into the
          // infield.
          const next = placeTurnLabel(anchors[k]!, cur.text, drawn, samples, others, { minX, maxX, minY, maxY }, turnFs, [3, 4.5, 6, 8, 11, 14, 18, 22], 22, 3, 10, 8, officialFor(circuit, k + 1))
          if (rectsOverlap(next.rect, startRect)) continue
          turnLabels[k] = { ...cur, x: next.x, y: next.y, rect: next.rect }
          placed[placed.indexOf(cur.rect)] = next.rect
          const [x0, y0, x1, y1] = next.rect
          if (x0 < minX) minX = x0
          if (x1 > maxX) maxX = x1
          if (y0 < minY) minY = y0
          if (y1 > maxY) maxY = y1
          moved = true
        }
        if (!moved) break
      }
    }
    const pad = 4
    viewBox = `${r1(minX - pad)} ${r1(minY - pad)} ${r1(maxX - minX + pad * 2)} ${r1(maxY - minY + pad * 2)}`
  }
  return (
    <svg
      viewBox={viewBox}
      className={className}
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {sectorSegs.length > 0 ? (
        sectorSegs.map((s) => <path key={s.color} d={s.d} stroke={s.color} />)
      ) : (
        <path d={rawD} />
      )}
      {start && (
        <g>
          <circle cx={start.x} cy={start.y} r={dotR} fill="var(--color-f1red)" stroke="var(--color-ink)" strokeWidth="1.2" />
          {label && (
            <text
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-numbers)"
              fontSize={START_FS}
              fontWeight="700"
              letterSpacing="0.5"
              fill="var(--color-f1red)"
              stroke="var(--color-carbon)"
              strokeWidth="1.1"
              paintOrder="stroke"
              strokeLinejoin="round"
            >
              START
            </text>
          )}
        </g>
      )}
      {[...turnLabels, ...subTurnLabels].map((l) => {
        // Official F1 map style, in both themes: white circle, thin
        // dark ring, dark bold number. Jeddah's official map is the
        // one exception: dark-navy badges with white zero-padded
        // numbers, sitting on the line.
        const jeddah = circuit === 'Jeddah'
        const cr = (turnCircleD(l.text, turnFs) - BADGE_HALO) / 2
        return (
          <g key={l.text}>
            <circle cx={l.x} cy={l.y} r={cr} fill={jeddah ? '#1a1d27' : '#ffffff'} stroke={jeddah ? '#1a1d27' : '#14161f'} strokeWidth={jeddah ? 0 : 0.3} />
            <text
              x={l.x}
              y={l.y}
              data-ax={r1(l.ax)}
              data-ay={r1(l.ay)}
              data-ox={l.ox.toFixed(2)}
              data-oy={l.oy.toFixed(2)}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-numbers)"
              fontSize={turnFs}
              fontWeight="700"
              fill={jeddah ? '#ffffff' : '#14161f'}
              stroke="none"
            >
              {l.text}
            </text>
          </g>
        )
      })}
      {sectorLabels.map((s) => (
        <text
          key={s.text}
          x={s.x}
          y={s.y}
          data-sector={s.text}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="var(--font-numbers)"
          fontSize={SECTOR_FS}
          fontWeight="700"
          letterSpacing="0.5"
          fill={s.color}
          stroke="var(--color-carbon)"
          strokeWidth="1.1"
          paintOrder="stroke"
          strokeLinejoin="round"
        >
          {s.text}
        </text>
      ))}
    </svg>
  )
}
