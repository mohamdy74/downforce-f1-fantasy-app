// Track data for the Weekend page — turn counts + turn names, verified
// 2026-12-01 against Wikipedia circuit articles and formula1.com
// corner-name articles (see `source` per circuit). A turn with no
// proper name is `null` (numbered only) — never invented. Madrid
// (Madring) is new for 2027: 22 turns per Wikipedia, only T12
// "La Monumental" has a verified name. Its outline was verified
// 2026-12-01 against the official F1 map (formula1.com 2026 Spain
// page): 22 turns + sub-turns 5A and 20A (24 markers).
// The start/finish marker on the outline sits at the traced path
// origin — the source track-map SVGs draw the circuit from the
// start/finish line.

export type TrackData = {
  /** Number of turns (corners) on the circuit. */
  turns: number
  /** Proper name per turn (index 0 = T1), or null when numbered only. */
  turnNames: (string | null)[]
  /** Where the start/finish straight sits on the track map, in words. */
  startStraight: string
  /** Verification source. */
  source: string
}

export const TRACK_DATA: Record<string, TrackData> = {
  "Sakhir": {
    turns: 15,
    turnNames: ["Michael Schumacher", null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "main pit straight along the south side of the map",
    source: "https://en.wikipedia.org/wiki/Bahrain_International_Circuit",
  },
  "Jeddah": {
    turns: 27,
    turnNames: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "long pit straight on the west (Red Sea / Corniche) side of the map",
    source: "https://en.wikipedia.org/wiki/Jeddah_Corniche_Circuit",
  },
  "Melbourne": {
    turns: 14,
    turnNames: ["Jones", "Brabham", null, null, "Whiteford", null, "Marina", "Lauda", null, null, "Ascari", "Stewart", "Senna", "Prost"],
    startStraight: "pit straight on the east side of the map",
    source: "https://en.wikipedia.org/wiki/Albert_Park_Circuit",
  },
  "Suzuka": {
    turns: 18,
    turnNames: ["First Curve", "First Curve", "S Curves", "S Curves", "S Curves", "S Curves", "Dunlop Curve", "Degner 1", "Degner 2", null, "Hairpin", "200R", "Spoon Curve", "Spoon Curve", "130R", "Casio Triangle", "Casio Triangle", null],
    startStraight: "pit straight along the south side of the map",
    source: "https://en.wikipedia.org/wiki/Suzuka_Circuit",
  },
  "Shanghai": {
    turns: 16,
    turnNames: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "pit straight on the south-west side of the map",
    source: "https://en.wikipedia.org/wiki/Shanghai_International_Circuit",
  },
  "Miami": {
    turns: 19,
    turnNames: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "pit straight on the north side of the map, alongside the Hard Rock Stadium",
    source: "https://en.wikipedia.org/wiki/Miami_International_Autodrome",
  },
  "Montréal": {
    turns: 14,
    turnNames: ["Senna S", "Virage Senna", null, null, null, null, null, "Pont de la Concorde", null, "L'Epingle", null, null, "Wall of Champions", "Wall of Champions"],
    startStraight: "pit straight along the south side of the map",
    source: "https://en.wikipedia.org/wiki/Circuit_Gilles_Villeneuve",
  },
  "Monaco": {
    turns: 19,
    turnNames: ["Sainte Dévote", "Beau Rivage", "Massenet", "Casino Square", "Mirabeau Superior", "Fairmont Hairpin", "Mirabeau Inferior", "Portier", "Tunnel", "Nouvelle Chicane", "Nouvelle Chicane", "Tabac", "Swimming Pool", "Swimming Pool", "Swimming Pool", "Swimming Pool", null, "La Rascasse", "Antony Noghès"],
    startStraight: "start/finish straight along the south (harbour) side of the map",
    source: "https://en.wikipedia.org/wiki/Circuit_de_Monaco",
  },
  "Portimão": {
    turns: 15,
    turnNames: ["Primeira", null, "Lagos", null, "Torre Vip", null, null, "Samsung", "Craig Jones", "Portimão", null, null, null, "Sagres", "Galp"],
    startStraight: "pit straight on the east side of the map",
    source: "https://en.wikipedia.org/wiki/Algarve_International_Circuit",
  },
  "Silverstone": {
    turns: 18,
    turnNames: ["Abbey", "Farm", "Village", "The Loop", "Aintree", "Brooklands", "Luffield", "Woodcote", "Copse", "Maggotts", null, "Becketts", "Becketts", "Chapel", "Stowe", "Vale", "Club", "Club"],
    startStraight: "pit straight (Hamilton Straight) on the west side of the map",
    source: "https://en.wikipedia.org/wiki/Silverstone_Circuit",
  },
  "Spielberg": {
    turns: 10,
    turnNames: ["Niki Lauda Kurve", null, "Remus", "Schlossgold", null, null, null, null, "Jochen Rindt Kurve", null],
    startStraight: "start/finish straight along the south side of the map",
    source: "https://en.wikipedia.org/wiki/Red_Bull_Ring",
  },
  "Spa-Francorchamps": {
    turns: 19,
    turnNames: ["La Source", "Eau Rouge", "Raidillon", "Raidillon", "Les Combes", "Les Combes", "Malmedy", "Bruxelles", "Jacky Ickx Curve", "Pouhon", "Pouhon", "Fagnes", "Fagnes", "Campus", "Curve Paul Frère", "Blanchimont", "Blanchimont", "Bus Stop", "Bus Stop"],
    startStraight: "pit straight along the south side of the map",
    source: "https://en.wikipedia.org/wiki/Circuit_de_Spa-Francorchamps",
  },
  "Budapest": {
    turns: 14,
    turnNames: ["Piquet", "Hamilton", "Spring", "Mansell", "Mogyoród", "Driving Center", "Driving Center", "Buda", "Pest", "Danube", "Alesi", "Schumacher", "Senna", "Szisz"],
    startStraight: "pit straight on the west side of the map",
    source: "https://en.wikipedia.org/wiki/Hungaroring",
  },
  "Monza": {
    turns: 11,
    turnNames: ["Prima Variante", "Prima Variante", "Biassono", "Seconda Variante", "Seconda Variante", "Lesmo 1", "Lesmo 2", "Variante Ascari", "Variante Ascari", "Variante Ascari", "Curva Alboreto"],
    startStraight: "pit straight along the south side of the map",
    source: "https://en.wikipedia.org/wiki/Autodromo_Nazionale_Monza",
  },
  "Madrid": {
    turns: 22,
    turnNames: [null, null, null, null, null, null, null, null, null, null, null, "La Monumental", null, null, null, null, null, null, null, null, null, null],
    startStraight: "pit straight on the west side of the map, running north into Turn 1 (verified against the official F1 map)",
    source: "https://en.wikipedia.org/wiki/Madring",
  },
  "Baku": {
    turns: 20,
    turnNames: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "long main straight along the east (Caspian seafront) side of the map",
    source: "https://en.wikipedia.org/wiki/Baku_City_Circuit",
  },
  "Istanbul": {
    turns: 14,
    turnNames: [null, null, null, null, null, null, null, "Diabolica", null, null, null, null, null, null],
    startStraight: "pit straight along the north side of the map",
    source: "https://en.wikipedia.org/wiki/Istanbul_Park",
  },
  "Singapore": {
    turns: 19,
    turnNames: ["Sheares", null, null, null, null, null, "Memorial", null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "pit straight along the north side of the map, beside the Singapore Flyer",
    source: "https://en.wikipedia.org/wiki/Marina_Bay_Street_Circuit",
  },
  "Austin": {
    turns: 20,
    turnNames: ["Big Red", null, "The Esses", "The Esses", "The Esses", "The Esses", null, null, null, null, "Bobby Pin", null, null, null, null, "Triple Apex", "Triple Apex", "Triple Apex", null, "The Andretti"],
    startStraight: "pit straight along the south side of the map",
    source: "https://en.wikipedia.org/wiki/Circuit_of_the_Americas",
  },
  "Mexico City": {
    turns: 17,
    turnNames: ["Ese Moisés Solana", "Ese Moisés Solana", "Ese Moisés Solana", null, null, null, null, null, null, null, null, null, null, null, null, null, "Peraltada"],
    startStraight: "long pit straight on the west side of the map",
    source: "https://en.wikipedia.org/wiki/Aut%C3%B3dromo_Hermanos_Rodr%C3%ADguez",
  },
  "São Paulo": {
    turns: 15,
    turnNames: ["Senna S", "Senna S", "Curva do Sol", "Descida do Lago", "Descida do Lago", "Ferradura", "Ferradura", "Laranjinha", "Pinheirinho", "Bico de Pato", "Mergulho", "Junção", "Café", "Subida dos Boxes", "Arquibancadas"],
    startStraight: "pit straight along the north side of the map",
    source: "https://en.wikipedia.org/wiki/Interlagos_Circuit",
  },
  "Las Vegas": {
    turns: 17,
    turnNames: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "pit straight on the west side of the map, in the permanent paddock section",
    source: "https://en.wikipedia.org/wiki/Las_Vegas_Strip_Circuit",
  },
  "Lusail": {
    turns: 16,
    turnNames: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "long main straight on the east side of the map",
    source: "https://en.wikipedia.org/wiki/Lusail_International_Circuit",
  },
  "Yas Marina": {
    turns: 16,
    turnNames: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    startStraight: "pit straight along the north side of the map",
    source: "https://en.wikipedia.org/wiki/Yas_Marina_Circuit",
  },
}

/** Turn count + names for a circuit, or undefined when unknown. */
export function trackData(circuit: string): TrackData | undefined {
  return TRACK_DATA[circuit]
}
