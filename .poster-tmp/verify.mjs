import { readFileSync } from 'node:fs'

const cards = JSON.parse(readFileSync('./.poster-tmp/cards.json', 'utf8'))
console.log(`${cards.length} circuit poster cards generated successfully`)
