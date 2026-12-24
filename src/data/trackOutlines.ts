// Track outline DATA (ARCH-05) — moved verbatim out of
// src/components/TrackOutline.tsx so that file holds only the
// geometry/label engine + component. Values, comments and provenance
// notes below are unchanged from the component file; only `export`
// was added. Label positions, sector colours and the FE-01 layout
// cache are untouched (the cache lives in TrackOutline.tsx).
// NOTE (Wave 5): the track-display redesign replaces the turn-number
// rendering, not these tables — sector/outlines data stays the source.

export const OUTLINES: Record<string, string> = {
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
export const FALLBACK = 'M50 16 A34 34 0 1 1 50 84 A34 34 0 1 1 50 16 Z'


/** TRACK OUTLINE v3 (2026-12-01) — explicit turn + sector data.
    The v2 curvature heuristic misnumbered turns (Bahrain T10/T13/T14
    proven wrong vs the official F1 map; Las Vegas's trace ran the
    wrong way round). Turn positions now come from the source
    circuit-map SVGs themselves: each map's printed turn numbers were
    mapped onto the trace (nearest-point arc fraction), so the
    numbering follows the true lap direction from the start/finish
    line. (The turn/label tables themselves were removed 2026-12-19
    as unread data — sectors-only display since 2026-12-05; they
    remain in git history.) Sector boundaries come from the SVGs' sector colours where
    the map prints them, else the midpoint in arc between the last
    turn of one sector and the first turn of the next (turn ranges
    from the FIA/official circuit maps). Never invented: Madrid's
    sectors are from race-report section descriptions (medium
    confidence, flagged in the report); Las Vegas sectors are
    pickyourpacef1's reading of the official F1 map. */
// Arc fractions where S1 ends and S2 ends (S3 runs from there to the
// start/finish line). SVG-derived where the source map colours the
// sectors; otherwise the midpoint in arc between the last turn of
// one sector and the first turn of the next.
export const SECTOR_ENDS: Record<string, [number, number]> = {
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
export const START_FRAC: Record<string, number> = {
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
export const SECTOR_COLORS = ['#38bdf8', '#34d399', '#a78bfa'] as const


/** Light-mode sector palette (UX-01/A11Y-03): the dark palette fails AA
    in light mode (S1 3.01, S2 2.19, S3 2.26 on #faf9f6 — need 4.5:1).
    Darkened per sector, same hues, verified >= 4.5:1 on #faf9f6,
    #ffffff and the #efede7 thumbnail chip (S1 5.66/5.96/5.09,
    S2 5.14/5.42/4.63, S3 5.51/5.80/4.96). Dark mode keeps SECTOR_COLORS
    (4.98–6.85:1 there). Strokes use the same colours, so they also clear
    the 3:1 non-text bar in light thumbnails. */
export const SECTOR_COLORS_LIGHT = ['#0369a1', '#047857', '#6d28d9'] as const


/** The one reversed trace: Las Vegas's polyline runs clockwise on
    screen while the real lap is anti-clockwise, so its numbering was
    exactly mirrored (app T1 sat where real T17 is). Reversed at load
    (origin kept) — SECTOR_ENDS / START_FRAC above are
    already in the reversed frame. */
export const REVERSED_TRACE = new Set(['Las Vegas'])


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
