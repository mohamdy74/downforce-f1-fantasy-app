import { readFileSync, writeFileSync } from 'node:fs'
const cards = JSON.parse(readFileSync('./.poster-tmp/cards.json', 'utf8'))
const pick = process.argv[2].split(',').map(Number)
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Titillium Web';font-weight:700;src:url('https://fonts.gstatic.com/s/titilliumweb/v17/NaPDcZTIAOhVxoMyOr9n_E7ffHjDGItzY5Sa.woff2') format('woff2')}
:root{--color-ink:#211d18;--color-carbon:#fff;--color-f1red:#e30003;--font-numbers:'Titillium Web',Arial,sans-serif}
body{margin:0;background:#faf9f6;display:flex;gap:24px;padding:24px}
.c{background:#fff;border:1px solid #ddd;width:900px;height:900px}
h2{font-family:'Titillium Web';margin:0;font-size:28px}
svg{width:100%;height:780px;display:block}
</style></head><body>
${pick.map((n) => `<div class="c"><h2>${cards[n].circuit}</h2>${cards[n].svg}</div>`).join('')}
</body></html>`
writeFileSync('./.poster-tmp/zoom.html', html)
