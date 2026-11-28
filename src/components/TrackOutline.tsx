// Circuit outlines for the Schedule cards (GRID PULSE, user reference
// 2026-11-28: white line on a dark chip; red line for the NEXT race).
// Simplified single-stroke loops in a 100x100 viewBox, traced from the
// Wikipedia circuit maps (List of Formula One circuits) — recognisable
// silhouettes + each track's signature feature (Suzuka figure-8, Spa
// triangle, Spielberg paper plane, Shanghai snail, Monaco hairpin...),
// not corner-accurate traces. Madrid (Madring, 2026 debut) is an
// approximation from the published layout description — re-check it
// against the official map before launch.

const OUTLINES: Record<string, string> = {
  // Bahrain — bottom straight, T1 hairpin bottom-right, infield dip top.
  Sakhir: 'M14 78 L80 82 L88 66 L82 50 L68 44 L62 58 L50 52 L44 36 L30 40 L22 56 L12 68 Z',
  // Jeddah — long thin coastal snake, hairpin at the top end.
  Jeddah: 'M34 88 L42 74 L38 60 L46 46 L42 32 L50 16 L60 22 L56 38 L64 52 L60 66 L68 78 L58 86 Z',
  // Melbourne — rounded rectangle, kinked top-right (T9-10).
  Melbourne: 'M24 26 L64 18 L78 22 L84 30 L82 60 L68 80 L32 82 L16 66 L18 42 Z',
  // Suzuka — figure-8 (self-crossing at the centre).
  Suzuka: 'M50 50 L30 24 A22 20 0 1 1 66 36 L50 50 L70 76 A22 20 0 1 1 34 64 Z',
  // Shanghai — snail curl top-left, long top straight, hairpin right.
  Shanghai: 'M28 34 Q18 40 22 50 Q28 60 40 58 L78 62 Q88 58 84 46 Q80 36 66 38 L46 40 Q36 40 34 32 Q33 26 28 34 Z',
  // Miami — long loop, tight twisty knot top-left.
  Miami: 'M20 66 L70 62 L86 52 L84 38 L70 32 L58 36 L50 24 L36 22 L28 32 L18 44 L14 56 Z',
  // Montréal — long thin loop, hairpin at the right end.
  Montréal: 'M14 54 L62 48 L84 54 L82 68 L56 74 L18 72 Z',
  // Monaco — compact twisty blob, hairpin dent top-right.
  Monaco: 'M28 24 L54 16 L74 24 L80 40 L72 52 L76 64 L58 80 L36 78 L22 62 L20 42 Z',
  // Portimão — bottom straight, sweeping top-left, kink top-right.
  Portimão: 'M14 74 L76 76 L86 60 L78 44 L62 38 L56 50 L42 44 L30 32 L18 42 L12 58 Z',
  // Silverstone — wide loop, pointed right end, notch bottom-left.
  Silverstone: 'M16 62 L54 54 L82 58 L88 44 L72 30 L46 26 L24 34 L12 48 Z',
  // Spielberg — paper plane, apex top, wide base.
  Spielberg: 'M52 14 L82 56 L88 72 L62 84 L36 80 L18 62 L30 36 Z',
  // Spa — big triangle, Eau Rouge kink on the left edge.
  'Spa-Francorchamps': 'M28 80 L40 58 L58 20 L86 72 L68 84 L40 84 Z',
  // Budapest — twisty bowl, compact rounded blob.
  Budapest: 'M28 26 L60 18 L80 32 L82 54 L68 74 L42 80 L22 66 L16 44 Z',
  // Monza — pistol: long bottom straight, Parabolica loop right.
  Monza: 'M14 74 L76 72 L88 58 L80 42 L66 38 L54 48 L42 38 L22 48 L12 62 Z',
  // Madrid (Madring) — APPROXIMATE: banked sweep top-right, tight
  // street zigzags left, northern loop bottom. Re-check vs official map.
  Madrid: 'M26 32 L58 20 L82 30 L86 50 L72 68 L50 78 L30 70 L20 52 L22 40 Z',
  // Baku — long bottom straight, castle pinch top-middle, wide right end.
  Baku: 'M12 72 L70 70 L86 58 L80 40 L62 36 L56 48 L42 44 L30 34 L18 42 L10 58 Z',
  // Istanbul — long top straight, T8 bulge left, rounded right end.
  Istanbul: 'M20 34 L76 30 L88 42 L84 58 L60 66 L24 66 L10 54 L14 42 Z',
  // Singapore — angular zigzag, point top, long bottom straight.
  Singapore: 'M50 14 L70 26 L64 42 L80 50 L72 66 L50 76 L26 70 L18 54 L26 38 L40 30 Z',
  // Austin — T1 peak top-left, long bottom straight, tight final sector.
  Austin: 'M28 22 L56 28 L78 42 L82 60 L64 78 L34 78 L16 60 L18 38 Z',
  // Mexico City — long shape, stadium loop bulge at the right end.
  'Mexico City': 'M14 62 L68 60 L84 52 L82 40 L68 36 L60 46 L46 42 L32 34 L18 40 L10 52 Z',
  // São Paulo (Interlagos) — rounded blob, dent right (Bico de Pato).
  'São Paulo': 'M32 18 L62 22 L78 38 L70 50 L78 64 L60 82 L36 80 L20 62 L18 38 Z',
  // Las Vegas — long thin wedge, hairpin bulge bottom-right.
  'Las Vegas': 'M18 34 L72 28 L88 42 L80 64 L58 74 L22 70 L12 52 Z',
  // Lusail — bottom straight, wavy left edge, big top-right curve.
  Lusail: 'M18 74 L72 72 L88 56 L82 36 L62 28 L50 38 L38 28 L24 36 L16 54 Z',
  // Yas Marina — long top straight, hairpin bulge left, tight right end.
  'Yas Marina': 'M18 34 L74 30 L88 44 L80 60 L62 66 L48 74 L30 68 L16 54 Z',
}

/** Generic loop used only if a circuit has no outline yet. */
const FALLBACK = 'M50 16 A34 34 0 1 1 50 84 A34 34 0 1 1 50 16 Z'

export function TrackOutline({ circuit, isNext = false }: {
  /** Must match the `circuit` field in season2027.ts. */
  circuit: string
  /** NEXT race: red line, matching the red card border. */
  isNext?: boolean
}) {
  const d = OUTLINES[circuit] ?? FALLBACK
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-11 w-11"
      fill="none"
      stroke={isNext ? 'var(--color-f1red-text)' : '#e8e9ee'}
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  )
}
