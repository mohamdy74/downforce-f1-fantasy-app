import { readFileSync } from 'node:fs'
const cards = JSON.parse(readFileSync('./.poster-tmp/cards.json', 'utf8'))
const i = Number(process.argv[2] ?? 0)
const c = cards[i]
console.log(c.circuit, c.turns)
const re = /<text x="([\d.-]+)" y="([\d.-]+)"[^>]*?>([^<]+)<\/text>/g
let m
while ((m = re.exec(c.svg))) console.log('text', JSON.stringify(m[3]), 'at', (+m[1]).toFixed(1), (+m[2]).toFixed(1))
const re2 = /<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)"/g
while ((m = re2.exec(c.svg))) console.log('circle', 'at', (+m[1]).toFixed(1), (+m[2]).toFixed(1), 'r', (+m[3]).toFixed(2))
