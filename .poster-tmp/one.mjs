import { readFileSync } from 'node:fs'
const cards = JSON.parse(readFileSync('./.poster-tmp/cards.json', 'utf8'))
const i = Number(process.argv[2] ?? 0)
const c = cards[i]
const re = /<text x="([\d.-]+)" y="([\d.-]+)"[^>]*?data-ax="([\d.-]+)"[^>]*?data-ay="([\d.-]+)"[^>]*?>([^<]+)<\/text>/g
let m
while ((m = re.exec(c.svg))) {
  const x = +m[1], y = +m[2], ax = +m[3], ay = +m[4], t = m[5]
  console.log(String(t).padStart(3), 'at', x, y, 'anchor', ax, ay, 'd', Math.hypot(x - ax, y - ay).toFixed(1))
}
