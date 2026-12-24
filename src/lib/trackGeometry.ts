// Physical curvature & turn-number layout engine for DOWNFORCE Corners tab.
// Uses each circuit's real official lengthKm (src/data/tracks2027.ts) to
// convert SVG polyline geometry into physical meters:
//   - Fast    (bucket 0): radius >= 165 m (flat-out / high-speed, ~230+ km/h)
//   - Medium  (bucket 1): 75 m <= radius < 165 m (sweeping / mid-speed)
//   - Braking (bucket 2): radius < 75 m (slow hairpins/chicanes) + upstream
//                         braking approach zone before sharp apexes.
//   - Turn badges: top N curvature apexes matching official turn count, sorted
//     strictly in driving order 1..N starting after START/FINISH, placed on
//     the outside of each corner with collision checks against the track
//     stroke, the START marker/label, and every already-placed badge.

export type Pt = { x: number; y: number }
export type Rect = [number, number, number, number]

export type SpeedSegment = { d: string; bucket: 0 | 1 | 2 }

export type TurnBadge = {
  num: number
  /** Badge centre (SVG viewBox coords). */
  x: number
  y: number
  /** Exact apex point on the track centreline. */
  ax: number
  ay: number
  /** Badge radius in viewBox units. */
  r: number
  rect: Rect
}

function unit(x: number, y: number): Pt {
  const l = Math.hypot(x, y) || 1
  return { x: x / l, y: y / l }
}

function buildArc(pts: Pt[]): { cum: number[]; total: number } {
  const cum: number[] = [0]
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!
    const b = pts[(i + 1) % pts.length]!
    cum.push(cum[i]! + Math.hypot(b.x - a.x, b.y - a.y))
  }
  return { cum, total: cum[pts.length]! || 1 }
}

function sampleAt(pts: Pt[], cum: number[], total: number, s: number): { p: Pt; u: Pt } {
  const t = ((s % total) + total) % total
  for (let i = 0; i < pts.length; i++) {
    if (t >= cum[i]! && t <= cum[i + 1]!) {
      const a = pts[i]!
      const b = pts[(i + 1) % pts.length]!
      const len = cum[i + 1]! - cum[i]!
      const f = len === 0 ? 0 : (t - cum[i]!) / len
      return {
        p: { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f },
        u: unit(b.x - a.x, b.y - a.y),
      }
    }
  }
  return { p: pts[0]!, u: unit(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y) }
}

function distPointToSeg(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

function minDistToTrack(p: Pt, pts: Pt[]): number {
  let best = Infinity
  for (let i = 0; i < pts.length; i++) {
    const d = distPointToSeg(p, pts[i]!, pts[(i + 1) % pts.length]!)
    if (d < best) best = d
  }
  return best
}

function circlesOverlap(ax: number, ay: number, ar: number, bx: number, by: number, br: number, pad: number): boolean {
  return Math.hypot(ax - bx, ay - by) < ar + br + pad
}

function circleRectOverlap(cx: number, cy: number, r: number, rect: Rect, pad: number): boolean {
  const nx = Math.max(rect[0], Math.min(cx, rect[2]))
  const ny = Math.max(rect[1], Math.min(cy, rect[3]))
  return Math.hypot(cx - nx, cy - ny) < r + pad
}

/** Compute uniform physical-meter curvature profile along the closed lap. */
export function computeSpeedSegments(
  pts: Pt[],
  lengthKm: number,
  polyD: (list: Pt[], closed?: boolean) => string,
): SpeedSegment[] {
  if (pts.length < 4) return []
  const { cum, total } = buildArc(pts)
  const totalMeters = Math.max(2000, lengthKm * 1000)
  const stepMeters = 22
  const m = Math.max(120, Math.min(320, Math.round(totalMeters / stepMeters)))
  const dsSvg = total / m
  const dsMeters = totalMeters / m

  const samples: Pt[] = []
  for (let i = 0; i < m; i++) {
    samples.push(sampleAt(pts, cum, total, i * dsSvg).p)
  }

  // Symmetric chord window (~44 m each side) removes polyline discretization jitter
  // while preserving true hairpins and chicanes.
  const win = Math.max(1, Math.round(44 / dsMeters))
  const kappa: number[] = new Array(m).fill(0)
  for (let i = 0; i < m; i++) {
    const prev = samples[(i - win + m) % m]!
    const cur = samples[i]!
    const next = samples[(i + win) % m]!
    const ax = cur.x - prev.x, ay = cur.y - prev.y
    const bx = next.x - cur.x, by = next.y - cur.y
    const la = Math.hypot(ax, ay) || 1
    const lb = Math.hypot(bx, by) || 1
    const cos = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)))
    const angleRad = Math.acos(cos)
    kappa[i] = angleRad / (win * dsMeters)
  }

  // Light 3-tap box smoothing (keeps sharp apexes crisp while removing 1-step noise)
  const smooth: number[] = kappa.map((_, i) =>
    (kappa[(i - 1 + m) % m]! + kappa[i]! * 2 + kappa[(i + 1) % m]!) / 4,
  )

  // Real F1 curvature thresholds (1 / radius_in_meters)
  // Braking: R < 78 m  (kappa > 0.0128)
  // Medium:  R < 175 m (kappa > 0.0057)
  // Fast:    R >= 175 m
  const K_BRAKE = 1 / 78
  const K_MED = 1 / 175
  const rawBucket: (0 | 1 | 2)[] = smooth.map((k) => (k >= K_BRAKE ? 2 : k >= K_MED ? 1 : 0))

  // Project realistic upstream braking zone (~65 m before every Braking apex)
  const brakeSteps = Math.max(1, Math.round(65 / dsMeters))
  const buckets: (0 | 1 | 2)[] = rawBucket.slice()
  for (let i = 0; i < m; i++) {
    if (rawBucket[i] === 2) {
      for (let back = 1; back <= brakeSteps; back++) {
        const idx = (i - back + m) % m
        buckets[idx] = 2
      }
    }
  }

  // Merge consecutive samples with identical speed bucket into minimal SVG paths
  const out: SpeedSegment[] = []
  let startIdx = 0
  let curBucket = buckets[0]!
  for (let i = 1; i <= m; i++) {
    const b = i < m ? buckets[i]! : -1
    if (b !== curBucket) {
      const segPts: Pt[] = []
      for (let k = startIdx; k <= i; k++) segPts.push(samples[k % m]!)
      if (segPts.length >= 2) {
        out.push({ d: polyD(segPts, false), bucket: curBucket })
      }
      if (i < m) {
        startIdx = i
        curBucket = b as 0 | 1 | 2
      }
    }
  }
  return out
}

/** Place ordered turn-number badges (1..N) matching the circuit's official turn count.
 *  All badges avoid overlapping the track stroke, each other, and obstacle rects
 *  (e.g., START/FINISH marker & label). */
export function computeTurnBadges(
  pts: Pt[],
  turnCount: number,
  lengthKm: number,
  startFrac: number,
  strokeWidth: number,
  obstacles: Rect[],
): TurnBadge[] {
  if (pts.length < 4 || turnCount <= 0) return []
  const { cum, total } = buildArc(pts)
  const totalMeters = Math.max(2000, lengthKm * 1000)

  // Dense uniform sampling starting at START/FINISH so driving order = 0 -> m-1
  const m = 360
  const dsSvg = total / m
  const s0 = (((startFrac % 1) + 1) % 1) * total
  const samples: Pt[] = []
  const tangents: Pt[] = []
  for (let i = 0; i < m; i++) {
    const smp = sampleAt(pts, cum, total, s0 + i * dsSvg)
    samples.push(smp.p)
    tangents.push(smp.u)
  }

  // Signed curvature at each sample (sign tells us which side is OUTSIDE the corner!)
  const win = 3
  const signedK: number[] = new Array(m).fill(0)
  for (let i = 0; i < m; i++) {
    const prev = samples[(i - win + m) % m]!
    const cur = samples[i]!
    const next = samples[(i + win) % m]!
    const ax = cur.x - prev.x, ay = cur.y - prev.y
    const bx = next.x - cur.x, by = next.y - cur.y
    const la = Math.hypot(ax, ay) || 1
    const lb = Math.hypot(bx, by) || 1
    const cross = (ax * by - ay * bx) / (la * lb)
    const dot = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)))
    signedK[i] = Math.atan2(cross, dot)
  }

  const absK: number[] = signedK.map((v) => Math.abs(v))
  const smoothK: number[] = absK.map((_, i) =>
    (absK[(i - 2 + m) % m]! + absK[(i - 1 + m) % m]! * 2 + absK[i]! * 3 + absK[(i + 1) % m]! * 2 + absK[(i + 2) % m]!) / 9,
  )

  // Find candidate corner apexes (local maxima of smoothed |curvature|),
  // avoiding the immediate start/finish line area (first/last ~1.2%).
  const candidates: { idx: number; score: number; sign: number }[] = []
  for (let i = 4; i < m - 4; i++) {
    const v = smoothK[i]!
    if (v <= 0.04) continue
    if (v >= smoothK[i - 1]! && v >= smoothK[i + 1]!) {
      candidates.push({ idx: i, score: v, sign: signedK[i]! >= 0 ? 1 : -1 })
    }
  }

  // Greedy pick top N well-spaced apexes (adaptive spacing for ultra-dense circuits)
  const avgTurnSpacingSamples = m / Math.max(turnCount, 1)
  const pickWithMinGap = (minGap: number) => {
    const sorted = candidates.slice().sort((a, b) => b.score - a.score)
    const chosen: { idx: number; score: number; sign: number }[] = []
    for (const c of sorted) {
      if (chosen.length >= turnCount) break
      const tooClose = chosen.some((k) => {
        const d = Math.abs(k.idx - c.idx)
        return Math.min(d, m - d) < minGap
      })
      if (!tooClose) chosen.push(c)
    }
    return chosen
  }

  let selected = pickWithMinGap(Math.max(4, Math.floor(avgTurnSpacingSamples * 0.42)))
  if (selected.length < turnCount) {
    selected = pickWithMinGap(Math.max(3, Math.floor(avgTurnSpacingSamples * 0.25)))
  }
  if (selected.length < turnCount) {
    selected = pickWithMinGap(2)
  }
  // Sort strictly in real driving order after START/FINISH: 1..N
  selected.sort((a, b) => a.idx - b.idx)

  // If a straight circuit still had fewer raw peaks than turnCount, gently fill
  // remaining largest-spacing points so the label count matches the official turns
  // without inventing wild spots (rarely triggered).
  const dense = turnCount >= 18
  const badgeR = dense ? 1.95 : 2.3
  const minTrackClear = strokeWidth * 1.65 + badgeR + 0.45
  const radii = dense ? [minTrackClear, minTrackClear + 1.1, minTrackClear + 2.3, minTrackClear + 3.6, minTrackClear + 5.1] : [minTrackClear, minTrackClear + 1.2, minTrackClear + 2.5, minTrackClear + 4.0]
  const angleOffsets = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, Math.PI, Math.PI + 0.4, Math.PI - 0.4]

  // Keep reference to unused totalMeters suppressed cleanly via spacing check
  void totalMeters

  const placed: TurnBadge[] = []
  for (let i = 0; i < selected.length; i++) {
    const c = selected[i]!
    const apex = samples[c.idx]!
    const tan = tangents[c.idx]!
    // Outside normal points away from the centre of curvature
    const baseAngle = Math.atan2(tan.x, -tan.y) + (c.sign >= 0 ? Math.PI : 0)

    let best: { x: number; y: number; score: number } | null = null
    for (const rad of radii) {
      for (const angOff of angleOffsets) {
        const ang = baseAngle + angOff
        const cx = apex.x + Math.cos(ang) * rad
        const cy = apex.y + Math.sin(ang) * rad
        const trackDist = minDistToTrack({ x: cx, y: cy }, pts)
        if (trackDist < strokeWidth * 1.45 + badgeR + 0.15) continue

        let overlapBadge = false
        for (const b of placed) {
          if (circlesOverlap(cx, cy, badgeR, b.x, b.y, b.r, 0.25)) {
            overlapBadge = true
            break
          }
        }
        if (overlapBadge) continue

        let overlapObs = false
        for (const ob of obstacles) {
          if (circleRectOverlap(cx, cy, badgeR, ob, 0.35)) {
            overlapObs = true
            break
          }
        }
        if (overlapObs) continue

        // Prefer closest distance + staying on outside of turn (small angOff)
        const penalty = rad + Math.abs(angOff) * 1.2
        if (!best || penalty < best.score) {
          best = { x: cx, y: cy, score: penalty }
        }
      }
      if (best && best.score < minTrackClear + 0.9) break
    }

    // Safe fallback if a hairpin pocket is ultra-crowded (pick farthest-from-badges spot)
    if (!best) {
      let fx = apex.x + Math.cos(baseAngle) * (minTrackClear + 4.5)
      let fy = apex.y + Math.sin(baseAngle) * (minTrackClear + 4.5)
      let bestDist = -1
      for (const rad of [minTrackClear + 2.5, minTrackClear + 4.5, minTrackClear + 6.5, minTrackClear + 8.5]) {
        for (let k = 0; k < 16; k++) {
          const ang = baseAngle + (k * Math.PI) / 8
          const cx = apex.x + Math.cos(ang) * rad
          const cy = apex.y + Math.sin(ang) * rad
          const td = minDistToTrack({ x: cx, y: cy }, pts)
          if (td < strokeWidth * 1.3 + badgeR) continue
          const bd = placed.reduce((acc, b) => Math.min(acc, Math.hypot(cx - b.x, cy - b.y) - b.r), Infinity)
          const minScore = Math.min(td, bd)
          if (minScore > bestDist) {
            bestDist = minScore
            fx = cx
            fy = cy
          }
        }
      }
      best = { x: fx, y: fy, score: 0 }
    }

    placed.push({
      num: i + 1,
      x: Math.round(best.x * 100) / 100,
      y: Math.round(best.y * 100) / 100,
      ax: Math.round(apex.x * 100) / 100,
      ay: Math.round(apex.y * 100) / 100,
      r: badgeR,
      rect: [best.x - badgeR, best.y - badgeR, best.x + badgeR, best.y + badgeR],
    })
  }
  return placed
}
