import { readFileSync } from 'node:fs'
const cards = JSON.parse(readFileSync('./.poster-tmp/cards.json', 'utf8'))
const issues = []
for (const c of cards) {
  const circles = [...c.svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)"/g)].map((m) => ({ x: +m[1], y: +m[2], r: +m[3] }))
  const dot = circles[0]
  const badges = circles.slice(1)
  const texts = [...c.svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*?font-size="([\d.]+)"[^>]*?>([^<]+)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], fs: +m[3], t: m[4] }))
  const start = texts.find((t) => t.t === 'START')
  const sectors = texts.filter((t) => /^S[123]$/.test(t.t))
  const turns = texts.filter((t) => !/^S[123]$/.test(t.t) && t.t !== 'START')
  // badge/badge circle overlap
  for (let i = 0; i < badges.length; i++)
    for (let j = i + 1; j < badges.length; j++) {
      const a = badges[i], b = badges[j]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (d < a.r + b.r) issues.push(`${c.circuit}: badges ${turns[i].t}/${turns[j].t} overlap ${(a.r + b.r - d).toFixed(2)}`)
    }
  // badge covering START dot
  for (const b of badges) if (Math.hypot(b.x - dot.x, b.y - dot.y) < b.r + dot.r) issues.push(`${c.circuit}: badge overlaps START dot`)
  // sector label over badge
  for (const s of sectors) {
    const hw = (2 * (4 * 0.62 + 0.25) + 1.2) / 2, hh = (4 * 1.3 + 1) / 2
    for (const b of badges) if (Math.abs(s.x - b.x) < hw + b.r - 0.2 && Math.abs(s.y - b.y) < hh + b.r - 0.2) issues.push(`${c.circuit}: ${s.t} over badge`)
  }
  // START text over badge circle (approx text half height 2, half width 7.4)
  if (start) for (const b of badges) if (Math.abs(start.x - b.x) < 7.4 + b.r - 1 && Math.abs(start.y - b.y) < 2.1 + b.r) issues.push(`${c.circuit}: START over badge ${turns[badges.indexOf(b)]?.t}`)
  // duplicate positions
  for (let i = 0; i < badges.length; i++)
    for (let j = i + 1; j < badges.length; j++) {
      if (Math.hypot(badges[i].x - badges[j].x, badges[i].y - badges[j].y) < 0.6) issues.push(`${c.circuit}: duplicate ${turns[i].t}/${turns[j].t}`)
    }
}
console.log(issues.length ? issues.join('\n') : 'clean')
