import { readFileSync } from 'node:fs'
const cards = JSON.parse(readFileSync('./.poster-tmp/cards.json', 'utf8'))
const W = 5 * (4 * 0.62 + 0.25) + 1.2
const H = 4 * 1.3 + 1
const SW = 2 * (4 * 0.62 + 0.25) + 1.2
const SH = 4 * 1.3 + 1
const ov = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
for (const c of cards) {
  const start = /<text x="([\d.-]+)" y="([\d.-]+)"[^>]*?font-size="4"[^>]*?>START</.exec(c.svg)
  const dot = /<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)" fill="var\(--color-f1red\)"/.exec(c.svg)
  const badges = [...c.svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)" fill="var\(--color-carbon\)"/g)].map((m) => ({ x: +m[1], y: +m[2], r: +m[3], t: /<text x="[\d.-]+" y="[\d.-]+"[^>]*?>([^<]+)<\/text>/ }))
  const texts = [...c.svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*?font-size="([\d.]+)"[^>]*?>([^<]+)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], fs: +m[3], t: m[4] }))
  const sb = start ? [+start[1] - W / 2, +start[2] - H / 2, +start[1] + W / 2, +start[2] + H / 2] : null
  const sd = dot ? Math.hypot(+start[1] - +dot[1], +start[2] - +dot[2]) : 0
  const clash = sb ? texts.filter((t) => t.t !== 'START' && ov(sb, [t.x - (t.fs < 4 ? SW : 1.6) / 2, t.y - (t.fs < 4 ? SH : 1.6) / 2, t.x + (t.fs < 4 ? SW : 1.6) / 2, t.y + (t.fs < 4 ? SH : 1.6) / 2])).map((t) => t.t) : []
  console.log(`${c.circuit.padEnd(18)} START d=${sd.toFixed(1)}${clash.length ? '  CLASH ' + clash.join(',') : ''}`)
}
