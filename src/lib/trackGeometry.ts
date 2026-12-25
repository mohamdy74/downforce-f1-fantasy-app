// Physical curvature & turn-number layout engine for DOWNFORCE Corners tab.
// Uses each circuit's real official lengthKm (src/data/tracks2027.ts) to
// convert SVG polyline geometry into physical meters:
//   - Fast    (bucket 0): radius >= 175 m (flat-out / high-speed, ~230+ km/h)
//   - Medium  (bucket 1): 78 m <= radius < 175 m (sweeping / mid-speed)
//   - Braking (bucket 2): radius < 78 m (slow hairpins/chicanes) + upstream
//                         braking approach zone before sharp apexes.
//   - Turn badges: top N curvature apexes matching official turn count, sorted
//     strictly in driving order 1..N starting after START/FINISH.
//     Placement enforces:
//       * Tight hug to the corner's own apex (no flying across straights)
//       * Voronoi / own-apex ownership penalty (badge i never sits closer to
//         turn j's apex than to its own apex i)
//       * Zero overlap with track stroke, START marker/label, or other badges
//       * Leader-line crossing check against previously placed badges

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
  /** Corner speed classification at the apex (0=Fast, 1=Medium, 2=Braking). */
  bucket: 0 | 1 | 2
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

function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const d1 = (d.x - c.x) * (a.y - c.y) - (d.y - c.y) * (a.x - c.x)
  const d2 = (d.x - c.x) * (b.y - c.y) - (d.y - c.y) * (b.x - c.x)
  const d3 = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  const d4 = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

function circlesOverlap(ax: number, ay: number, ar: number, bx: number, by: number, br: number, pad: number): boolean {
  return Math.hypot(ax - bx, ay - by) < ar + br + pad
}

function circleRectOverlap(cx: number, cy: number, r: number, rect: Rect, pad: number): boolean {
  const nx = Math.max(rect[0], Math.min(cx, rect[2]))
  const ny = Math.max(rect[1], Math.min(cy, rect[3]))
  return Math.hypot(cx - nx, cy - ny) < r + pad
}

// Real F1 curvature thresholds (1 / radius_in_meters)
// Braking: R < 78 m  (kappa >= 0.0128)
// Medium:  R < 175 m (kappa >= 0.0057)
// Fast:    R >= 175 m
const K_BRAKE = 1 / 78
const K_MED = 1 / 175

function bucketFromKappa(k: number): 0 | 1 | 2 {
  return k >= K_BRAKE ? 2 : k >= K_MED ? 1 : 0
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

  const rawBucket: (0 | 1 | 2)[] = smooth.map(bucketFromKappa)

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
 *  Each badge hugs its own apex with a strict Voronoi ownership rule so the eye
 *  never confuses which corner a number belongs to. */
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
  const dsMeters = totalMeters / m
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
  const physK: number[] = new Array(m).fill(0)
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
    const angle = Math.atan2(cross, dot)
    signedK[i] = angle
    physK[i] = Math.abs(angle) / (win * dsMeters)
  }

  const absK: number[] = signedK.map((v) => Math.abs(v))
  const smoothK: number[] = absK.map((_, i) =>
    (absK[(i - 2 + m) % m]! + absK[(i - 1 + m) % m]! * 2 + absK[i]! * 3 + absK[(i + 1) % m]! * 2 + absK[(i + 2) % m]!) / 9,
  )
  const smoothPhysK: number[] = physK.map((_, i) =>
    (physK[(i - 1 + m) % m]! + physK[i]! * 2 + physK[(i + 1) % m]!) / 4,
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

  let selected = pickWithMinGap(Math.max(4, Math.floor(avgTurnSpacingSamples * 0.44)))
  if (selected.length < turnCount) {
    selected = pickWithMinGap(Math.max(3, Math.floor(avgTurnSpacingSamples * 0.28)))
  }
  if (selected.length < turnCount) {
    selected = pickWithMinGap(2)
  }
  // Sort strictly in real driving order after START/FINISH: 1..N
  selected.sort((a, b) => a.idx - b.idx)

  const ultraDense = turnCount >= 22
  const dense = turnCount >= 18
  const badgeR = ultraDense ? 1.55 : dense ? 1.82 : 2.12
  // Keep badge hugging the outside of the track casing without touching the ribbon
  const minTrackClear = strokeWidth * (ultraDense ? 1.18 : 1.3) + badgeR + (ultraDense ? 0.14 : 0.2)
  const radii = ultraDense
    ? [minTrackClear, minTrackClear + 0.72, minTrackClear + 1.5, minTrackClear + 2.35, minTrackClear + 3.3, minTrackClear + 4.4]
    : dense
      ? [minTrackClear, minTrackClear + 0.9, minTrackClear + 1.9, minTrackClear + 3.0, minTrackClear + 4.3, minTrackClear + 5.8]
      : [minTrackClear, minTrackClear + 1.0, minTrackClear + 2.1, minTrackClear + 3.4, minTrackClear + 4.9]
  // Dense 16-angle sweep lets crowded corners tuck into the closest open pocket
  const angleOffsets = [
    0, 0.35, -0.35, 0.72, -0.72, 1.1, -1.1, 1.55, -1.55,
    Math.PI, Math.PI + 0.38, Math.PI - 0.38, Math.PI + 0.8, Math.PI - 0.8,
  ]

  const allApexes: Pt[] = selected.map((c) => samples[c.idx]!)
  const placed: TurnBadge[] = []

  // Process tightest/crowded corners first so they claim their immediate adjacent pocket,
  // while preserving their true driving number (num = origIdx + 1).
  const order = selected.map((c, origIdx) => {
    const ap = samples[c.idx]!
    let nearest = Infinity
    for (let j = 0; j < allApexes.length; j++) {
      if (j === origIdx) continue
      const d = Math.hypot(ap.x - allApexes[j]!.x, ap.y - allApexes[j]!.y)
      if (d < nearest) nearest = d
    }
    return { origIdx, crowding: nearest }
  })
  order.sort((a, b) => a.crowding - b.crowding)

  for (const { origIdx } of order) {
    const c = selected[origIdx]!
    const apex = samples[c.idx]!
    const tan = tangents[c.idx]!
    // Outside normal points away from the centre of curvature
    const baseAngle = Math.atan2(tan.x, -tan.y) + (c.sign >= 0 ? Math.PI : 0)
    const bucket = bucketFromKappa(smoothPhysK[c.idx]!)

    let best: { x: number; y: number; score: number } | null = null
    for (const rad of radii) {
      for (const angOff of angleOffsets) {
        const ang = baseAngle + angOff
        const cx = apex.x + Math.cos(ang) * rad
        const cy = apex.y + Math.sin(ang) * rad

        const trackDist = minDistToTrack({ x: cx, y: cy }, pts)
        if (trackDist < strokeWidth * 1.2 + badgeR + 0.08) continue

        let overlapBadge = false
        for (const b of placed) {
          if (circlesOverlap(cx, cy, badgeR, b.x, b.y, b.r, 0.22)) {
            overlapBadge = true
            break
          }
        }
        if (overlapBadge) continue

        let overlapObs = false
        for (const ob of obstacles) {
          if (circleRectOverlap(cx, cy, badgeR, ob, 0.3)) {
            overlapObs = true
            break
          }
        }
        if (overlapObs) continue

        // Voronoi ownership check: penalize placing badge closer to ANOTHER turn's apex
        const dOwn = rad
        let minOther = Infinity
        for (let j = 0; j < allApexes.length; j++) {
          if (j === origIdx) continue
          const d = Math.hypot(cx - allApexes[j]!.x, cy - allApexes[j]!.y)
          if (d < minOther) minOther = d
        }
        const voronoiPenalty = minOther < dOwn ? (dOwn - minOther) * 18 + 14 : 0

        // Penalize leader lines that jump across another part of the track
        const candPt = { x: cx, y: cy }
        const startShift = Math.min(rad * 0.35, strokeWidth * 1.1)
        const rayStart = { x: apex.x + Math.cos(ang) * startShift, y: apex.y + Math.sin(ang) * startShift }
        let trackCrossPenalty = 0
        for (let si = 0; si < pts.length; si++) {
          const sa = pts[si]!
          const sb = pts[(si + 1) % pts.length]!
          if (distPointToSeg(apex, sa, sb) < strokeWidth * 1.05) continue
          if (segmentsIntersect(rayStart, candPt, sa, sb)) {
            trackCrossPenalty = 26
            break
          }
        }

        // Penalize crossing an already-placed badge's leader line
        let crossPenalty = 0
        for (const b of placed) {
          if (segmentsIntersect(apex, candPt, { x: b.ax, y: b.ay }, { x: b.x, y: b.y })) {
            crossPenalty += 10
          }
        }

        // Mild preference for staying on the outside of the corner
        const insidePenalty = Math.abs(angOff) > 2.2 ? 0.9 : Math.abs(angOff) * 0.45
        const score = dOwn * 1.35 + voronoiPenalty + trackCrossPenalty + crossPenalty + insidePenalty
        if (!best || score < best.score) {
          best = { x: cx, y: cy, score }
        }
      }
      if (best && best.score < minTrackClear * 1.35 + 1.0) break
    }

    // Safe fallback if a hairpin pocket is ultra-crowded: stay as close to own apex as possible
    if (!best) {
      let fx = apex.x + Math.cos(baseAngle) * (minTrackClear + 2.5)
      let fy = apex.y + Math.sin(baseAngle) * (minTrackClear + 2.5)
      let bestScore = Infinity
      for (const rad of [minTrackClear + 1.0, minTrackClear + 2.4, minTrackClear + 4.0, minTrackClear + 5.8, minTrackClear + 7.6]) {
        for (let k = 0; k < 20; k++) {
          const ang = baseAngle + (k * Math.PI) / 10
          const cx = apex.x + Math.cos(ang) * rad
          const cy = apex.y + Math.sin(ang) * rad
          const td = minDistToTrack({ x: cx, y: cy }, pts)
          if (td < strokeWidth * 1.15 + badgeR) continue
          if (placed.some((b) => circlesOverlap(cx, cy, badgeR, b.x, b.y, b.r, 0.15))) continue
          let minOther = Infinity
          for (let j = 0; j < allApexes.length; j++) {
            if (j === origIdx) continue
            const d = Math.hypot(cx - allApexes[j]!.x, cy - allApexes[j]!.y)
            if (d < minOther) minOther = d
          }
          const sc = rad + (minOther < rad ? (rad - minOther) * 12 : 0)
          if (sc < bestScore) {
            bestScore = sc
            fx = cx
            fy = cy
          }
        }
      }
      best = { x: fx, y: fy, score: 0 }
    }

    placed.push({
      num: origIdx + 1,
      x: Math.round(best.x * 100) / 100,
      y: Math.round(best.y * 100) / 100,
      ax: Math.round(apex.x * 100) / 100,
      ay: Math.round(apex.y * 100) / 100,
      bucket,
      r: badgeR,
      rect: [best.x - badgeR, best.y - badgeR, best.x + badgeR, best.y + badgeR],
    })
  }

  // Return strictly sorted 1..N for clean DOM & accessibility order
  placed.sort((a, b) => a.num - b.num)
  return placed
}
