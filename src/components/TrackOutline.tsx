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
// points (the old fixed 0 0 100 100 left ~40% dead space). The
// polyline renders as a Catmull-Rom→bezier spline through the
// traced vertices (2026-12-19 smoothing, see pointsToD) with round
// joins/caps — corners read as corners, not spikes. STROKE 2026-12-01: the outline is WHITE
// (var(--color-ink)) for every circuit; the START dot stays red.
// Stroke width is tuned per circuit (DETAIL_STROKE below): the
// tightest tracks (Monaco, Jeddah…) get a thin line so adjacent
// parallel sections stay distinct — widths come from the measured
// minimum distance between non-adjacent segments of each trace.
// SECTORS-ONLY DISPLAY (redesign 2026-12-05): the outline is
// coloured by its three sectors (S1/S2/S3) with small sector labels
// and a START marker — NO turn numbers, NO turn names, NO turn
// chips anywhere. The old turn-number badge placer (official-style
// pass, 2026-12-01) was deleted with this redesign: it was the
// main-thread bottleneck (up to 307 ms on Jeddah) and the user
// asked for sectors only. The sector tables (SECTOR_ENDS,
// START_FRAC) and the outline traces are unchanged — the shapes
// are still the real traced circuits. The unread turn-count /
// label-direction tables were removed 2026-12-19 (git history).
// Sakhir data
// verified 2026-12-01 against the corner-by-corner layout (F1 Fandom
// / formula1.com): T1 west end of the main straight, T4 top-left
// peak, T5–T7 S, T8 150° hairpin kink, T9+T10 180° left onto the back
// straight, T11 eastern peak, T14 onto the main straight.

import { memo, useEffect, useSyncExternalStore } from 'react'

// ARCH-05: outline data lives in src/data/trackOutlines.ts now.
import { OUTLINES, FALLBACK, SECTOR_ENDS, START_FRAC, SECTOR_COLORS, SECTOR_COLORS_LIGHT, SPEED_COLORS, SPEED_COLORS_LIGHT, REVERSED_TRACE, DETAIL_STROKE } from '../data/trackOutlines'
import { trackData } from '../data/tracks2027'
import { computeSpeedSegments, computeTurnBadges, type TurnBadge } from '../lib/trackGeometry'
export { DETAIL_STROKE } from '../data/trackOutlines'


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

function unit(x: number, y: number): Pt {
  const l = Math.hypot(x, y) || 1
  return { x: x / l, y: y / l }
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


type Rect = [number, number, number, number]

function rectsOverlap(a: Rect, b: Rect, m = 0.5): boolean {
  return a[0] - m < b[2] && b[0] - m < a[2] && a[1] - m < b[3] && b[1] - m < a[3]
}



/** ARCH-05: the one path serializer — `pointsToOpenD` was identical
    except for the trailing `Z`, so it is now `pointsToD(pts, false)`.
    Closed (default) = the full outline / fallback; open = one sector
    segment, whose ends are interpolated arc points, not the trace
    origin — closing it would draw a straight chord across the lap. */
function pointsToD(pts: Pt[], closed = true): string {
  const r = (n: number) => Math.round(n * 10) / 10
  if (pts.length < 3) {
    return `M ${r(pts[0]!.x)} ${r(pts[0]!.y)}` + pts.slice(1).map((p) => ` L ${r(p.x)} ${r(p.y)}`).join('') + (closed ? ' Z' : '')
  }
  /* SMOOTHING (user 2026-12-19: "كل الكورنرات حادة" — every corner
     looked sharp/angular): the traces are RDP-simplified polylines,
     so drawn as straight segments the corners spike. Render as a
     Catmull-Rom spline converted to cubic beziers instead. The
     spline passes through every traced vertex (shape, sector
     boundaries and the START point stay exactly where the data
     puts them); long straights are subdivided first so rounding
     stays local to the corner instead of bowing the straight, and
     each control offset is clamped to 45% of its segment so tight
     hairpins (Monaco, Baku) cannot overshoot into loops. Open
     sector slices keep their interpolated endpoints exact — the
     phantom neighbours are reflections, so the end tangents follow
     the first/last segment. */
  const sub: Pt[] = []
  const segCount = closed ? pts.length : pts.length - 1
  for (let i = 0; i < segCount; i++) {
    const a = pts[i]!
    const b = pts[(i + 1) % pts.length]!
    sub.push(a)
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const parts = Math.ceil(len / 14)
    for (let k = 1; k < parts; k++) {
      sub.push({ x: a.x + ((b.x - a.x) * k) / parts, y: a.y + ((b.y - a.y) * k) / parts })
    }
  }
  if (!closed) sub.push(pts[pts.length - 1]!)
  const at = (i: number): Pt => {
    if (closed) return sub[((i % sub.length) + sub.length) % sub.length]!
    if (i < 0) return { x: 2 * sub[0]!.x - sub[1]!.x, y: 2 * sub[0]!.y - sub[1]!.y }
    if (i >= sub.length) {
      const last = sub[sub.length - 1]!
      const prev = sub[sub.length - 2]!
      return { x: 2 * last.x - prev.x, y: 2 * last.y - prev.y }
    }
    return sub[i]!
  }
  const clampOff = (dx: number, dy: number, max: number): Pt => {
    const l = Math.hypot(dx, dy)
    return l > max && l > 0 ? { x: (dx / l) * max, y: (dy / l) * max } : { x: dx, y: dy }
  }
  let d = `M ${r(sub[0]!.x)} ${r(sub[0]!.y)}`
  const curves = closed ? sub.length : sub.length - 1
  for (let i = 0; i < curves; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y)
    const o1 = clampOff((p2.x - p0.x) / 6, (p2.y - p0.y) / 6, segLen * 0.45)
    const o2 = clampOff((p3.x - p1.x) / 6, (p3.y - p1.y) / 6, segLen * 0.45)
    d += ` C ${r(p1.x + o1.x)} ${r(p1.y + o1.y)}, ${r(p2.x - o2.x)} ${r(p2.y - o2.y)}, ${r(p2.x)} ${r(p2.y)}`
  }
  return d + (closed ? ' Z' : '')
}

/** START label: small red text (fontSize 4.5) right next to the dot.
    Same clean-first placement as the sector labels: closest radius
    with a spot clear of the track wins, expansion capped so the
    viewBox never balloons for the label. Centered text. The score
    also prefers the direction that tucks the label's near edge
    closest to the dot (the wide label's long side toward the dot
    reads as attached). */
const START_FS = 4.0
function startLabelBox(cx: number, cy: number): Rect {
  // Calibrated: "START" renders ~14.2×5.5 at fs 4.5.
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
  /** Near-edge gaps from the dot's circle, as for the sector labels:
      the box's support extent plus the gap is the centre distance,
      so a wide label drops below/above the dot instead of straddling
      it. */
  gaps: number[] = [1.2, 2.2, 3.4, 5.0],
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
      // Placed after the sector labels: never cover one. The dot is
      // cleared by construction (support extent + dotR).
      const overlap = placed.some((r) => rectsOverlap(rect, r)) ? 1 : 0
      // Closeness beats the line: START sits right at the dot even
      // when it grazes the track (it has a halo). Covering a badge
      // is the only real failure — 200 — and the repair pass moves
      // the badge if it still happens.
      const score = hits * 60 + overlap * 200 + expansion * 6 + D * 1.5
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

/** Smoothed trace path for a circuit (0–100 viewBox space), for
    ghost/decorative use — a single stroke, no sectors, no labels, no
    START dot. Same Catmull-Rom smoothing as the component. */
/** Parsed-trace cache: the 24 outline strings never change, so parse
    once per string instead of on every render (TrackOutline renders
    once per thumbnail + detail, and trackOutlineViewBox is called on
    the HomeTab 1s tick). parsePolyline returns a fresh array; callers
    only read it (Las Vegas reversal builds a new array). */
const parseCache = new Map<string, Pt[] | null>()
function parsePolylineCached(d: string): Pt[] | null {
  const hit = parseCache.get(d)
  if (hit !== undefined) return hit
  const pts = parsePolyline(d)
  parseCache.set(d, pts)
  return pts
}

/** ARCH-12: parse + validate every outline once at module load, so a
    malformed table entry throws HERE with the circuit name instead of
    blowing up mid-render (the old failure: 88 non-null assertions on
    parsed polylines, a bad entry throwing `pts[0] is undefined` from
    deep inside the label placer). Runs once on import; the parse
    results land in parseCache, so the first render reuses them. */
function validateOutlineData(): void {
  for (const [circuit, d] of Object.entries(OUTLINES)) {
    const fail = (why: string): never => {
      throw new Error(`TrackOutline: bad outline data for ${circuit}: ${why}`)
    }
    const pts = parsePolylineCached(d)
    if (!pts || pts.length < 3) fail('outline does not parse to a polyline of 3+ points')
    const ends = SECTOR_ENDS[circuit]
    if (!ends || !(ends[0] > 0 && ends[0] < ends[1] && ends[1] < 1)) fail('SECTOR_ENDS not 0 < s1 < s2 < 1')
    const start = START_FRAC[circuit]
    if (start === undefined || !Number.isFinite(start) || start < 0 || start >= 1) fail('START_FRAC outside [0, 1)')
  }
}
validateOutlineData()

/** Light theme? The theme is the `light` class on <html> (lib/theme).
    Read via useSyncExternalStore so a memo()ed TrackOutline still
    re-renders when the user toggles the theme (memo only blocks
    parent-driven re-renders; a store change re-renders this component). */
function useIsLightTheme(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const obs = new MutationObserver(onChange)
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
      return () => obs.disconnect()
    },
    () => document.documentElement.classList.contains('light'),
    () => false,
  )
}

/** Everything TrackOutline renders except the theme-dependent sector
    colours (those are applied at render from the palette). The layout
    is a pure function of (circuit, showStart, showSectors,
    strokeWidth) — the outline data is static — so it is computed once
    per key and reused (FE-01: the old turn-label placer ran inline
    per render, up to a 307 ms longtask on Jeddah detail open; the
    sectors-only layout is far cheaper, but the cache stays). */
type SpeedSegment = { d: string; bucket: 0 | 1 | 2 }
type TickMark = { x1: number; y1: number; x2: number; y2: number }
type TrackLayout = {
  viewBox: string
  rawD: string
  /** Sector segment paths (3, or [] when the circuit has no sector data). */
  sectorDs: string[]
  /** Perpendicular timing-beam tick marks at S1|S2, S2|S3, and S/F. */
  sectorTicks: TickMark[]
  /** Real GPS corner-speed classification segments (0=Fast, 1=Med, 2=Slow). */
  speedViewBox: string
  speedSegs: SpeedSegment[]
  turnBadges: TurnBadge[]
  start: Pt | null
  startTan: Pt | null
  dotR: number
  label: { x: number; y: number } | null
  /** Sector labels without colour — the palette is picked at render. */
  sectorLabels: { x: number; y: number; text: string; rect: Rect }[]
}
const layoutCache = new Map<string, TrackLayout>()
function getTrackLayout(circuit: string, showStart: boolean, showSectors: boolean, strokeWidth: number): TrackLayout {
  const key = `${circuit}|${showStart ? 1 : 0}|${showSectors ? 1 : 0}|${strokeWidth}`
  const hit = layoutCache.get(key)
  if (hit) return hit
  const layout = computeTrackLayout(circuit, showStart, showSectors, strokeWidth)
  layoutCache.set(key, layout)
  return layout
}

/** Idle warm-up (FE-01): a detail layout is only computed when its
    detail first opens. Warm all 24 detail layouts in
    idle time after the first TrackOutline mounts (usually the Weekend
    list, round order — the next race first), one circuit per idle
    callback. requestIdleCallback only fires when the main thread is
    idle, so this never competes with a tap or a scroll — no cancel
    needed (a tap landing mid-task waits at most one circuit's
    layout, no worse than the unwarmed first open). */
let warmStarted = false
function warmDetailLayouts(): void {
  if (warmStarted) return
  warmStarted = true
  const order = Object.keys(OUTLINES)
  let i = 0
  const step = () => {
    const circuit = order[i++]!
    if (circuit === undefined) return
    getTrackLayout(circuit, true, true, DETAIL_STROKE[circuit] ?? 2.4)
    if (i < order.length) {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(step)
      else setTimeout(step, 50)
    }
  }
  if (typeof requestIdleCallback === 'function') requestIdleCallback(step)
  else setTimeout(step, 50)
}

const smoothPathCache = new Map<string, string>()
export function trackOutlinePath(circuit: string): string | null {
  const raw = OUTLINES[circuit]
  if (!raw) return null
  const hit = smoothPathCache.get(circuit)
  if (hit) return hit
  const pts = parsePolylineCached(raw)
  const d = pts ? pointsToD(pts) : raw
  smoothPathCache.set(circuit, d)
  return d
}

/** Tight viewBox around a circuit's verified trace (0–100 space),
    padded by 2 units — pairs with trackOutlinePath so a ghost svg
    sizes to the trace instead of the square 0 0 100 100 box (whose
    empty bands would overflow a short hero card). */
export function trackOutlineViewBox(circuit: string): string {
  const pts = parsePolylineCached(OUTLINES[circuit] ?? FALLBACK)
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

function computeTrackLayout(circuit: string, showStart: boolean, showSectors: boolean, strokeWidth: number): TrackLayout {
  const d = OUTLINES[circuit] ?? FALLBACK
  let pts = parsePolylineCached(d)
  // Las Vegas: the trace runs the wrong way round — reverse it at
  // load (origin kept) so SECTOR_ENDS / START_FRAC, which are
  // already in the reversed frame, line up.
  if (pts && REVERSED_TRACE.has(circuit)) pts = [pts[0]!, ...pts.slice(1).reverse()]
  const sectorEnds = SECTOR_ENDS[circuit]
  const startFrac = START_FRAC[circuit]
  const polyD = (list: Pt[], closed = false) =>
    list.length === 0
      ? ''
      : 'M ' + list.map((p) => `${Math.round(p.x * 100) / 100} ${Math.round(p.y * 100) / 100}`).join(' L ') + (closed ? ' Z' : '')
  // Real high-res GPS polylines (45–95 pts): direct segments preserve true
  // straights, crisp hairpins, and chicanes without fake spline wobble.
  const rawD = pts ? (pts.length >= 40 ? polyD(pts, true) : pointsToD(pts)) : d
  const startArc = showStart && pts && startFrac !== undefined ? (() => { const { cum, total } = arcTable(pts); return pointAtArc(pts, cum, total, startFrac * total) })() : null
  const start = startArc?.p ?? null
  const startTan = startArc?.u ?? null
  const sectorDs: string[] = []
  const sectorTicks: TickMark[] = []
  if (pts && sectorEnds && startFrac !== undefined) {
    const bounds: [number, number][] = [
      [startFrac, sectorEnds[0]],
      [sectorEnds[0], sectorEnds[1]],
      [sectorEnds[1], startFrac],
    ]
    bounds.forEach(([f0, f1]) => {
      const slice = arcSlice(pts!, f0, f1)
      sectorDs.push(pts!.length >= 40 ? polyD(slice, false) : pointsToD(slice, false))
    })
    const { cum, total } = arcTable(pts)
    const tickHalf = Math.max(1.8, strokeWidth * 1.45)
    for (const frac of [sectorEnds[0], sectorEnds[1]]) {
      const { p, u } = pointAtArc(pts, cum, total, frac * total)
      const nx = -u.y
      const ny = u.x
      sectorTicks.push({
        x1: p.x - nx * tickHalf,
        y1: p.y - ny * tickHalf,
        x2: p.x + nx * tickHalf,
        y2: p.y + ny * tickHalf,
      })
    }
  }
  // Physical curvature (meters) for Corners / Speed mode.
  const tInfo = trackData(circuit)
  const lengthKm = tInfo?.lengthKm ?? 5.0
  const speedSegs: SpeedSegment[] = pts ? computeSpeedSegments(pts, lengthKm, polyD) : []
  // The START dot scales with the line so it stays visible on the
  // thinnest tracks.
  const dotR = Math.min(1.9, Math.max(1.35, strokeWidth * 0.72))
  const r1 = (n: number) => Math.round(n * 10) / 10
  // Tight viewBox around the traced points, expanded to contain the
  // START label and sector labels when shown.
  let viewBox = '0 0 100 100'
  let speedViewBox = '0 0 100 100'
  let label: { x: number; y: number } | null = null
  let startLabelRect: Rect | null = null
  const sectorLabels: { x: number; y: number; text: string; rect: Rect }[] = []
  let turnBadges: TurnBadge[] = []
  if (pts) {
    const drawn = pts
    // Rects already occupied by labels (START dot first, then sector labels).
    const placed: Rect[] = []
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (const p of drawn) {
      if (p.x < minX) minX = p.x
      if (p.x > maxX) maxX = p.x
      if (p.y < minY) minY = p.y
      if (p.y > maxY) maxY = p.y
    }
    if (start) {
      // Reserve the dot itself so no sector label covers it. The START
      // text is placed after the sector labels (below) so it can dodge
      // them.
      placed.push([start.x - dotR - 1, start.y - dotR - 1, start.x + dotR + 1, start.y + dotR + 1])
    }
    // Sector labels S1/S2/S3 at each sector's mid-arc (detail view
    // only). Placed after the START-dot reservation, before START so
    // START can dodge them.
    if (showSectors && sectorEnds && startFrac !== undefined) {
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
        sectorLabels.push({ x: spot.x, y: spot.y, text, rect: spot.rect })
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
      // sector label). Placed last so it can dodge the sector labels.
      // The old big white label below the dot is gone.
      // placed[0] is the dot's own reservation; the label is meant to
      // sit beside the dot, so it is not an obstacle here (edgeGap
      // keeps the text off the circle).
      const spot = placeStartLabel(start, drawn, placed.slice(1), { minX, maxX, minY, maxY }, dotR)
      label = { x: spot.x, y: spot.y }
      startLabelRect = spot.rect
      const [lx0, ly0, lx1, ly1] = spot.rect
      if (lx0 < minX) minX = lx0
      if (lx1 > maxX) maxX = lx1
      if (ly0 < minY) minY = ly0
      if (ly1 > maxY) maxY = ly1
      placed.push(spot.rect)
    }
    const pad = 4
    viewBox = `${r1(minX - pad)} ${r1(minY - pad)} ${r1(maxX - minX + pad * 2)} ${r1(maxY - minY + pad * 2)}`

    // Ordered turn numbers (Corners tab only) with tight bounds ignoring hidden S1/S2/S3 labels
    speedViewBox = viewBox
    if (showSectors && tInfo && startFrac !== undefined) {
      const obs: Rect[] = []
      if (start) obs.push([start.x - dotR - 1.2, start.y - dotR - 1.2, start.x + dotR + 1.2, start.y + dotR + 1.2])
      if (startLabelRect) obs.push(startLabelRect)
      turnBadges = computeTurnBadges(pts, tInfo.turns, lengthKm, startFrac, strokeWidth, obs)
      let sMinX = Infinity, sMaxX = -Infinity, sMinY = Infinity, sMaxY = -Infinity
      for (const p of drawn) {
        if (p.x < sMinX) sMinX = p.x
        if (p.x > sMaxX) sMaxX = p.x
        if (p.y < sMinY) sMinY = p.y
        if (p.y > sMaxY) sMaxY = p.y
      }
      if (startLabelRect) {
        if (startLabelRect[0] < sMinX) sMinX = startLabelRect[0]
        if (startLabelRect[2] > sMaxX) sMaxX = startLabelRect[2]
        if (startLabelRect[1] < sMinY) sMinY = startLabelRect[1]
        if (startLabelRect[3] > sMaxY) sMaxY = startLabelRect[3]
      }
      for (const b of turnBadges) {
        if (b.rect[0] < sMinX) sMinX = b.rect[0]
        if (b.rect[2] > sMaxX) sMaxX = b.rect[2]
        if (b.rect[1] < sMinY) sMinY = b.rect[1]
        if (b.rect[3] > sMaxY) sMaxY = b.rect[3]
      }
      const sPad = 2.0
      speedViewBox = `${r1(sMinX - sPad)} ${r1(sMinY - sPad)} ${r1(sMaxX - sMinX + sPad * 2)} ${r1(sMaxY - sMinY + sPad * 2)}`
    }
  }
  return { viewBox, speedViewBox, rawD, sectorDs, sectorTicks, speedSegs, turnBadges, start, startTan, dotR, label, sectorLabels }
}

type TrackOutlineProps = {
  /** Must match the `circuit` field in season2027.ts. */
  circuit: string
  /** Weekend detail only: mark the start/finish point on the outline. */
  showStart?: boolean
  /** Weekend detail only: show the S1/S2/S3 sector labels. Thumbnails
      show the coloured sector segments without labels. */
  showSectors?: boolean
  className?: string
  /** Line weight in viewBox units (detail view passes the per-circuit
      DETAIL_STROKE value; list thumbnails use the default). */
  strokeWidth?: number
  /** Animate stroke draw-on in the detail view (honors reduced motion). */
  animate?: boolean
  /** Single-color silhouette for list thumbnails (keeps Weekend calm). */
  monochrome?: boolean
  /** Accent colour for monochrome mode (NEXT race uses brand red). */
  monoTone?: 'muted' | 'accent'
  /** Optional focused sector (0 = S1, 1 = S2, 2 = S3) to dim the others. */
  highlightSector?: 0 | 1 | 2 | null
  /** Colour mode: telemetry sectors (S1/S2/S3) or GPS corner speed heatmap. */
  colorMode?: 'sectors' | 'speed'
}

function TrackOutlineInner({ circuit, showStart = false, showSectors = false, className = 'h-11 w-11', strokeWidth = 5, animate = false, monochrome = false, monoTone = 'muted', highlightSector = null, colorMode = 'sectors' }: TrackOutlineProps) {
  // Geometry is cached per (circuit, props); only the sector palette
  // is theme-dependent and it is applied here, at render.
  const isLight = useIsLightTheme()
  // Start the idle warm-up of the 24 detail layouts on first mount.
  useEffect(() => { warmDetailLayouts() }, [])
  const { viewBox, speedViewBox, rawD, sectorDs, sectorTicks, speedSegs, turnBadges, start, startTan, dotR, label, sectorLabels } = getTrackLayout(circuit, showStart, showSectors, strokeWidth)
  const activeViewBox = !monochrome && colorMode === 'speed' && showSectors ? speedViewBox : viewBox
  const sectorColors = isLight ? SECTOR_COLORS_LIGHT : SECTOR_COLORS
  const speedColors = isLight ? SPEED_COLORS_LIGHT : SPEED_COLORS
  return (
    <svg
      viewBox={activeViewBox}
      className={animate ? `${className} df-track-draw` : className}
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {monochrome ? (
        <path
          d={rawD}
          pathLength={animate ? 1 : undefined}
          stroke={monoTone === 'accent' ? 'var(--color-f1red-text)' : 'var(--color-ink)'}
          strokeOpacity={monoTone === 'accent' ? 1 : 0.72}
        />
      ) : (
        <>
          {/* Official F1.com style: outer hairline + solid dark asphalt ribbon */}
          <path
            d={rawD}
            stroke="var(--color-track-edge)"
            strokeWidth={strokeWidth * 3.1}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={rawD}
            stroke="var(--color-track-casing)"
            strokeWidth={strokeWidth * 2.55}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {colorMode === 'speed' && speedSegs.length > 0 ? (
            speedSegs.map((seg, i) => (
              <path
                key={i}
                d={seg.d}
                stroke={speedColors[seg.bucket]}
                strokeWidth={strokeWidth * 1.05}
                strokeLinecap="butt"
              />
            ))
          ) : sectorDs.length > 0 ? (
            <>
              {sectorDs.map((d, i) => {
                const dimmed = highlightSector !== null && highlightSector !== i
                return (
                  <path
                    key={i}
                    d={d}
                    pathLength={animate ? 1 : undefined}
                    stroke={sectorColors[i]!}
                    strokeWidth={strokeWidth * 1.05}
                    strokeLinecap="butt"
                    strokeOpacity={dimmed ? 0.2 : 1}
                    style={{ transition: 'stroke-opacity 180ms ease' }}
                  />
                )
              })}
              {showSectors && sectorTicks.map((t, i) => (
                <line
                  key={i}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke="#ffffff"
                  strokeWidth={Math.max(0.65, strokeWidth * 0.55)}
                  strokeLinecap="butt"
                />
              ))}
            </>
          ) : (
            <path d={rawD} pathLength={animate ? 1 : undefined} strokeWidth={strokeWidth * 1.05} />
          )}
          {/* Suzuka figure-8 bridge: draw subtle gap + asphalt ribbon under S3 overpass */}
          {colorMode === 'sectors' && circuit === 'Suzuka' && sectorDs[2] && (
            <>
              <path
                d={sectorDs[2]}
                pathLength={animate ? 1 : undefined}
                stroke="var(--color-carbon)"
                strokeWidth={strokeWidth * 3.4}
                strokeLinecap="round"
                strokeOpacity={highlightSector === 1 ? 0 : 0.92}
              />
              <path
                d={sectorDs[2]}
                pathLength={animate ? 1 : undefined}
                stroke="var(--color-track-casing)"
                strokeWidth={strokeWidth * 2.55}
                strokeLinecap="round"
                strokeOpacity={highlightSector === 1 ? 0 : 1}
              />
              <path
                d={sectorDs[2]}
                pathLength={animate ? 1 : undefined}
                stroke={sectorColors[2]}
                strokeWidth={strokeWidth * 1.05}
                strokeLinecap="butt"
                strokeOpacity={highlightSector !== null && highlightSector !== 2 ? 0.2 : 1}
                style={{ transition: 'stroke-opacity 180ms ease' }}
              />
            </>
          )}
        </>
      )}
      {start && (
        <g>
          {startTan ? (() => {
            const ang = (Math.atan2(startTan.y, startTan.x) * 180) / Math.PI
            const ch = Math.max(2.6, strokeWidth * 2.55)
            const cw = Math.max(1.25, strokeWidth * 1.05)
            const cells = 4
            const cellH = ch / cells
            const cellW = cw / 2
            return (
              <g transform={`translate(${start.x} ${start.y}) rotate(${ang})`}>
                <rect x={-cw / 2 - 0.35} y={-ch / 2 - 0.35} width={cw + 0.7} height={ch + 0.7} fill="#111116" stroke="none" />
                {Array.from({ length: cells }).map((_, r) =>
                  [0, 1].map((c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={-cw / 2 + c * cellW}
                      y={-ch / 2 + r * cellH}
                      width={cellW}
                      height={cellH}
                      fill={(r + c) % 2 === 0 ? '#ffffff' : '#111116'}
                      stroke="none"
                    />
                  )),
                )}
              </g>
            )
          })() : (
            <circle cx={start.x} cy={start.y} r={dotR} fill="var(--color-f1red)" stroke="var(--color-carbon)" strokeWidth="1.0" />
          )}
          {label && (
            <g>
              <rect
                x={label.x - 7.8}
                y={label.y - 2.9}
                width={15.6}
                height={5.8}
                rx={1.5}
                fill="var(--color-carbon)"
                stroke="var(--color-f1red-text)"
                strokeWidth="0.45"
              />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="var(--font-numbers)"
                fontSize="3.4"
                fontWeight="700"
                letterSpacing="0.5"
                fill="var(--color-f1red-text)"
                stroke="none"
              >
                START
              </text>
            </g>
          )}
        </g>
      )}
      {!monochrome && colorMode === 'sectors' && sectorLabels.map((s, i) => {
        const dimmed = highlightSector !== null && highlightSector !== i
        return (
          <g key={s.text} data-sector={s.text} opacity={dimmed ? 0.25 : 1} style={{ transition: 'opacity 180ms ease' }}>
            <rect
              x={s.x - 4.4}
              y={s.y - 2.6}
              width={8.8}
              height={5.2}
              rx={1.3}
              fill="var(--color-carbon)"
              stroke={sectorColors[i]!}
              strokeWidth="0.45"
            />
            <text
              x={s.x}
              y={s.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-numbers)"
              fontSize="3.2"
              fontWeight="700"
              letterSpacing="0.4"
              fill={isLight && i === 1 ? '#8a6b00' : sectorColors[i]!}
              stroke="none"
            >
              {s.text}
            </text>
          </g>
        )
      })}
      {!monochrome && colorMode === 'speed' && showSectors && turnBadges.map((b) => {
        const dx = b.x - b.ax
        const dy = b.y - b.ay
        const dist = Math.hypot(dx, dy) || 1
        const ex = b.x - (dx / dist) * b.r
        const ey = b.y - (dy / dist) * b.r
        const ringColor = speedColors[b.bucket]
        const fs = b.r >= 2.0 ? (b.num >= 10 ? 2.05 : 2.4) : (b.num >= 10 ? 1.8 : 2.1)
        return (
          <g key={b.num} data-turn={b.num}>
            <line
              x1={b.ax}
              y1={b.ay}
              x2={ex}
              y2={ey}
              stroke={ringColor}
              strokeOpacity={0.78}
              strokeWidth={0.38}
              strokeLinecap="round"
            />
            <circle
              cx={b.ax}
              cy={b.ay}
              r={0.62}
              fill="var(--color-ink)"
              stroke="var(--color-carbon)"
              strokeWidth={0.28}
            />
            <circle
              cx={b.x}
              cy={b.y}
              r={b.r}
              fill="var(--color-carbon)"
              stroke={ringColor}
              strokeWidth={0.44}
            />
            <text
              x={b.x}
              y={b.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-numbers)"
              fontSize={fs}
              fontWeight="700"
              fill="var(--color-ink)"
              stroke="none"
            >
              {b.num}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** Memoized: props are primitives, and the layout comes from the
    module cache, so a parent re-render (e.g. Weekend filter change)
    no longer re-runs the label placer. Theme changes still re-render
    via useIsLightTheme (store subscription, not props). */
export const TrackOutline = memo(TrackOutlineInner)

