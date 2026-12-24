// Track data for the Weekend page — turn counts + circuit lengths,
// verified 2026-12-01 against Wikipedia circuit articles (turns) and
// 2026-12-04 against formula1.com circuit guides + Wikipedia
// (lengths). Madrid (Madring) is new for 2027: 22 turns per
// Wikipedia. Its outline was verified 2026-12-01 against the
// official F1 map (formula1.com 2026 Spain page): 22 turns +
// sub-turns 5A and 20A (24 markers). Spielberg is 4.326 km — the FIA
// re-measured it in June 2025 (4.318 km before); the FIA 2025
// circuit map states "Circuit Centreline Length = 4.326 km".
// Race laps are computed, not stored: 2027 GP distance is the
// fewest complete laps exceeding 290 km (Monaco 260 km; FIA 2027
// Sporting Regs Art. B2.5.2), sprint the fewest exceeding 100 km.
// Lengths re-verified 2026-12-24 against every official
// formula1.com/en/racing/2027/<round> page (Jeddah corrected to
// 6.175 km); official per-race lap counts were still blank there,
// so counts are derived by the rule at the user's decision.
// The start/finish marker on the outline sits at the traced path
// origin — the source track-map SVGs draw the circuit from the
// start/finish line.

export type TrackData = {
  /** Number of turns (corners) on the circuit. */
  turns: number
  /** Circuit length in kilometres (one lap). */
  lengthKm: number
  /** Where the start/finish straight sits on the track map, in words. */
  startStraight: string
}

export const TRACK_DATA: Record<string, TrackData> = {
  "Sakhir": {
    turns: 15,
    lengthKm: 5.412,
    startStraight: "main pit straight along the south side of the map",
  },
  "Jeddah": {
    turns: 27,
    lengthKm: 6.175,
    startStraight: "long pit straight on the west (Red Sea / Corniche) side of the map",
  },
  "Melbourne": {
    turns: 14,
    lengthKm: 5.278,
    startStraight: "pit straight on the east side of the map",
  },
  "Suzuka": {
    turns: 18,
    lengthKm: 5.807,
    startStraight: "pit straight along the south side of the map",
  },
  "Shanghai": {
    turns: 16,
    lengthKm: 5.451,
    startStraight: "pit straight on the south-west side of the map",
  },
  "Miami": {
    turns: 19,
    lengthKm: 5.412,
    startStraight: "pit straight on the north side of the map, alongside the Hard Rock Stadium",
  },
  "Montréal": {
    turns: 14,
    lengthKm: 4.361,
    startStraight: "pit straight along the south side of the map",
  },
  "Monaco": {
    turns: 19,
    lengthKm: 3.337,
    startStraight: "start/finish straight along the south (harbour) side of the map",
  },
  "Portimão": {
    turns: 15,
    lengthKm: 4.653,
    startStraight: "pit straight on the east side of the map",
  },
  "Silverstone": {
    turns: 18,
    lengthKm: 5.891,
    startStraight: "pit straight (Hamilton Straight) on the west side of the map",
  },
  "Spielberg": {
    turns: 10,
    lengthKm: 4.326,
    startStraight: "start/finish straight along the south side of the map",
  },
  "Spa-Francorchamps": {
    turns: 19,
    lengthKm: 7.004,
    startStraight: "pit straight along the south side of the map",
  },
  "Budapest": {
    turns: 14,
    lengthKm: 4.381,
    startStraight: "pit straight on the west side of the map",
  },
  "Monza": {
    turns: 11,
    lengthKm: 5.793,
    startStraight: "pit straight along the south side of the map",
  },
  "Madrid": {
    turns: 22,
    lengthKm: 5.414,
    startStraight: "pit straight on the west side of the map, running north into Turn 1 (verified against the official F1 map)",
  },
  "Baku": {
    turns: 20,
    lengthKm: 6.003,
    startStraight: "long main straight along the east (Caspian seafront) side of the map",
  },
  "Istanbul": {
    turns: 14,
    lengthKm: 5.338,
    startStraight: "pit straight along the north side of the map",
  },
  "Singapore": {
    turns: 19,
    lengthKm: 4.927,
    startStraight: "pit straight along the north side of the map, beside the Singapore Flyer",
  },
  "Austin": {
    turns: 20,
    lengthKm: 5.513,
    startStraight: "pit straight along the south side of the map",
  },
  "Mexico City": {
    turns: 17,
    lengthKm: 4.304,
    startStraight: "long pit straight on the west side of the map",
  },
  "São Paulo": {
    turns: 15,
    lengthKm: 4.309,
    startStraight: "pit straight along the north side of the map",
  },
  "Las Vegas": {
    turns: 17,
    lengthKm: 6.201,
    startStraight: "pit straight on the west side of the map, in the permanent paddock section",
  },
  "Lusail": {
    turns: 16,
    lengthKm: 5.419,
    startStraight: "long main straight on the east side of the map",
  },
  "Yas Marina": {
    turns: 16,
    lengthKm: 5.281,
    startStraight: "pit straight along the north side of the map",
  },
}

/** Turn count + length for a circuit, or undefined when unknown. */
export function trackData(circuit: string): TrackData | undefined {
  return TRACK_DATA[circuit]
}

/** Fewest complete laps exceeding the 2027 GP distance. */
export function raceLaps(circuit: string, data: TrackData): number {
  const baseKm = circuit === 'Monaco' ? 260 : 290
  return Math.floor(baseKm / data.lengthKm) + 1
}

/** Fewest complete laps exceeding the 100 km sprint distance. */
export function sprintLaps(data: TrackData): number {
  return Math.floor(100 / data.lengthKm) + 1
}
