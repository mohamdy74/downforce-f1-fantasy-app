import { readFileSync } from 'node:fs'
const cards = JSON.parse(readFileSync('./.poster-tmp/cards.json', 'utf8'))
const num = (s) => Number(s)
for (const c of cards) {
  const badges = [...c.svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)" fill="var\(--color-carbon\)"[\s\S]*?<text x="([\d.-]+)" y="([\d.-]+)"[^>]*data-ax="([\d.-]+)"[^>]*data-ay="([\d.-]+)"[^>]*>([^<]+)<\/text>/g)]
    .map((m) => ({ x: num(m[1]), y: num(m[2]), r: num(m[3]), tx: num(m[4]), ty: num(m[5]), ax: num(m[6]), ay: num(m[7]), t: m[8] }))
  const far = badges.filter((b) => Math.hypot(b.x - b.ax, b.y - b.ay) > 5.5)
  const overlaps = []
  for (let i = 0; i < badges.length; i++)
    for (let j = i + 1; j < badges.length; j++) {
      const a = badges[i], b = badges[j]
      if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 0.05) overlaps.push(`${a.t}/${b.t}`)
    }
  const out = badges.filter((b) => ((b.x - b.ax) * (b.x - b.ax) > 0 ? 0 : 0))
  console.log(`${c.circuit.padEnd(18)} n=${String(badges.length).padEnd(3)} far=${String(far.length).padEnd(2)} ${far.map((b) => b.t + ':' + Math.hypot(b.x - b.ax, b.y - b.ay).toFixed(1)).join(' ')}${overlaps.length ? '  OVERLAP ' + overlaps.join(' ') : ''}`)
}
