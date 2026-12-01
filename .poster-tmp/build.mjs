import { readFileSync, writeFileSync } from 'node:fs'

const cards = JSON.parse(readFileSync('./.poster-tmp/cards.json', 'utf8'))
const COLS = 4
const W = 2480
const MAP_H = 470

const card = (c) => `
  <article class="card">
    <header>
      <div class="no">R${c.round}</div>
      <div class="title">${c.gp}</div>
      <div class="turns">${c.turns} turns</div>
    </header>
    <div class="loc">${c.circuit} · ${c.country}</div>
    <div class="map-wrap">${c.svg}</div>
  </article>`

const rows = []
for (let i = 0; i < cards.length; i += COLS) rows.push(cards.slice(i, i + COLS))

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<style>
@font-face{font-family:'Titillium Web';font-weight:700;src:url('https://fonts.gstatic.com/s/titilliumweb/v17/NaPDcZTIAOhVxoMyOr9n_E7ffHjDGItzY5Sa.woff2') format('woff2')}
@font-face{font-family:'Titillium Web';font-weight:400;src:url('https://fonts.gstatic.com/s/titilliumweb/v17/NaPecZTIAOhVxoMyOr9n_E7fdMPmDaZRbrw.woff2') format('woff2')}
:root{
  --color-ink:#211d18; --color-carbon:#fff; --color-f1red:#e30003;
  --font-display:'Titillium Web',Arial,sans-serif; --font-numbers:'Titillium Web',Arial,sans-serif;
}
*{box-sizing:border-box}
html,body{margin:0;background:#faf9f6;color:#211d18;font-family:'Titillium Web',Arial,sans-serif}
.page{width:${W}px;padding:70px 56px 44px}
h1{font-style:italic;font-weight:700;font-size:96px;letter-spacing:1px;text-align:center;margin:0;line-height:1}
.rule{width:180px;height:5px;background:#e30003;margin:22px auto 14px;border-radius:3px}
.sub{text-align:center;font-size:28px;color:#6b655c;margin:0 0 42px}
.grid{display:grid;grid-template-columns:repeat(${COLS},1fr);gap:22px}
.card{background:#fff;border:1px solid #e6e2da;border-radius:8px;padding:18px 20px 10px;display:flex;flex-direction:column}
header{display:flex;align-items:center;gap:10px}
.no{background:#e30003;color:#fff;font-weight:700;font-size:15px;padding:3px 7px;border-radius:4px;letter-spacing:.5px}
.title{font-weight:700;font-size:22px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.turns{font-size:14.5px;color:#6b655c;white-space:nowrap}
.loc{font-size:14px;color:#6b655c;margin:6px 0 4px}
.map-wrap{height:${MAP_H}px}
.map{display:block;width:100%;height:100%}
footer{margin-top:30px;display:flex;align-items:center;justify-content:center;gap:26px;font-size:16px;color:#8a847a}
.legend{display:flex;align-items:center;gap:22px;font-weight:600}
.legend i{display:inline-block;width:26px;height:4px;border-radius:2px;margin-right:7px;vertical-align:middle}
</style></head>
<body><div class="page">
<h1>DOWNFORCE 2027</h1>
<div class="rule"></div>
<div class="sub">All 24 Circuits — every turn, every sector</div>
<div class="grid">${rows.flat().map(card).join('')}</div>
<footer>
  <span class="legend"><span><i style="background:#0099e0"></i>S1</span><span><i style="background:#20c45f"></i>S2</span><span><i style="background:#ff8918"></i>S3</span></span>
  <span>Outlines, turn numbers and sector boundaries rendered by the Downforce app from its own data</span>
</footer>
</div></body></html>`

writeFileSync('./.poster-tmp/poster.html', html)
console.log('ok', cards.length)
