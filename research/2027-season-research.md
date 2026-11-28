# 2027 Formula 1 Season — Research for Downforce F1 Fantasy App

**Research date:** 28 November 2026
**Status at time of research: the full 2027 calendar IS officially confirmed, and the full 22-driver grid IS confirmed.**
This is a change from the usual expectation that a 2027 calendar/grid would still be incomplete in late 2026. Do not treat 2027 as TBD by default — see the counts below.

## Headline counts

| Item | Confirmed | TBD / unconfirmed |
|---|---:|---:|
| Calendar rounds | **24 / 24** | 0 |
| Race dates (weekend dates) | **24 / 24** | 0 |
| Sprint rounds | **10 / 10 named** | 0 |
| Teams | **11 / 11** | 0 |
| Driver seats | **22 / 22** | 0 |
| Driver race numbers | **22 / 22 listed** (see caveats) | 0 seats, but 2 number caveats below |

**Caveats that do NOT change the counts above:**
- Türkiye (Round 17, Istanbul) is marked `*Subject to FIA circuit homologation` in the official calendar announcement.
- The Middle East rounds were officially confirmed, but reporting in September 2026 noted F1 had contingency plans if the US–Iran conflict made Bahrain/Saudi Arabia/Qatar/Abu Dhabi impossible, with a decision expected by end-September 2026. Later reporting (Front Office Sports, ~10 November 2026) said F1 would proceed with its final 2026 Middle East races and open 2027 there. Treat the calendar as confirmed, but keep a contingency flag in the app data model for Rounds 1, 2, 23, 24.
- Kimi Antonelli's race number: listed as #12 (his career number). Pit Debrief (18 Nov 2026, updated 26 Nov 2026) notes that, as 2026 championship leader / champion-elect, he would have to choose between #12 and #1. Do not hard-code #1 unless/until F1 confirms it.
- Rafael Câmara's number: #50 per Câmara's own announcement (RacingNews365) and Pit Debrief. Some databases (e.g. Sportradar / RaceFans snapshots) list #51 — treat #50 as the driver-confirmed number and re-check against the FIA entry list before launch.

---

## 1. Confirmed 2027 calendar

**Primary source:** Formula 1 / FIA official announcement, "2027 calendar announced with 10 Sprint events", published 16 September 2026, following World Motor Sport Council approval.
- https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/
- Also: https://www.formula1.com/en/racing/2027
- Corroborated by McLaren, 16 September 2026: https://www.mclaren.com/racing/formula-1/2026/2027-calendar-announced/
- Corroborated by Sky Sports, 16 September 2026: https://www.skysports.com/f1/news/13588439/f1-2027-calendar-announced-with-bahrain-to-host-season-opener-and-increase-in-sprint-weekends-in-24-race-schedule

**Overview:** 24 Grands Prix across 22 countries and five continents. Pre-season testing: Bahrain (Sakhir), 24–27 February 2027 (four days, up from three). Season opener: Bahrain GP, race day Sunday 14 March 2027. Season finale: Abu Dhabi GP, race day Sunday 12 December 2027.
**Changes vs 2026:** Portugal (Portimão) and Türkiye (Istanbul) return; Barcelona and Zandvoort (Netherlands) drop off. The Spanish GP moves to Madrid (Madring). Sprint weekends rise from 6 to 10.

| Round | Grand Prix | Circuit / venue | Country | Weekend dates | Race day | Sprint? | Status | Source |
|---:|---|---|---|---|---|---|---|---|
| 1 | Bahrain GP | Sakhir (Bahrain International Circuit) | Bahrain | 12–14 Mar 2027 | Sun 14 Mar | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 2 | Saudi Arabian GP | Jeddah | Saudi Arabia | 19–21 Mar 2027 | Sun 21 Mar | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 3 | Australian GP | Melbourne (Albert Park) | Australia | 2–4 Apr 2027 | Sun 4 Apr | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 4 | Japanese GP | Suzuka | Japan | 9–11 Apr 2027 | Sun 11 Apr | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 5 | Chinese GP | Shanghai | China | 16–18 Apr 2027 | Sun 18 Apr | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 6 | Miami GP | Miami | USA | 30 Apr–2 May 2027 | Sun 2 May | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 7 | Canadian GP | Montréal | Canada | 21–23 May 2027 | Sun 23 May | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 8 | Monaco GP | Monaco (Monte Carlo) | Monaco | 4–6 Jun 2027 | Sun 6 Jun | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 9 | Portuguese GP | Portimão | Portugal | 18–20 Jun 2027 | Sun 20 Jun | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 10 | British GP | Silverstone | United Kingdom | 2–4 Jul 2027 | Sun 4 Jul | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 11 | Austrian GP | Spielberg (Red Bull Ring) | Austria | 9–11 Jul 2027 | Sun 11 Jul | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 12 | Belgian GP | Spa-Francorchamps | Belgium | 23–25 Jul 2027 | Sun 25 Jul | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 13 | Hungarian GP | Budapest (Hungaroring) | Hungary | 30 Jul–1 Aug 2027 | Sun 1 Aug | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 14 | Italian GP | Monza | Italy | 3–5 Sep 2027 | Sun 5 Sep | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 15 | Spanish GP | Madrid (Madring) | Spain | 10–12 Sep 2027 | Sun 12 Sep | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 16 | Azerbaijan GP | Baku | Azerbaijan | 24–26 Sep 2027 | Sun 26 Sep | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 17 | Turkish GP | Istanbul (Istanbul Park) | Türkiye | 1–3 Oct 2027 | Sun 3 Oct | No | Confirmed* | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 18 | Singapore GP | Singapore (Marina Bay) | Singapore | 8–10 Oct 2027 | Sun 10 Oct | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 19 | United States GP | Austin (Circuit of the Americas) | USA | 22–24 Oct 2027 | Sun 24 Oct | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 20 | Mexico City GP | Mexico City (Autódromo Hermanos Rodríguez) | Mexico | 29–31 Oct 2027 | Sun 31 Oct | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 21 | São Paulo GP | São Paulo (Interlagos) | Brazil | 5–7 Nov 2027 | Sun 7 Nov | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 22 | Las Vegas GP | Las Vegas | USA | 18–20 Nov 2027 | Sat 20 Nov | No | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 23 | Qatar GP | Lusail | Qatar | 3–5 Dec 2027 | Sun 5 Dec | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |
| 24 | Abu Dhabi GP | Yas Marina | United Arab Emirates | 10–12 Dec 2027 | Sun 12 Dec | Yes | Confirmed | https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/ |

\* Round 17 Türkiye: `Subject to FIA circuit homologation` (official calendar footnote).
Race-day weekdays were verified against the calendar dates (all Sundays except Las Vegas, Saturday 20 November 2027 — consistent with Las Vegas being a Saturday-night race). Note: one secondary source (Sky Sports table) listed Las Vegas as 19–21 November; the official F1/FIA announcement and formula1.com both give 18–20 November — use the official dates.

---

## 2. Confirmed 2027 teams and drivers — 11 teams, 22 drivers

**Primary sources:**
- Motor Sport Magazine, "F1 2027 driver line-ups" (updated ~26 November 2026 — states "The driver line-up for the 2027 Formula 1 season is now complete"): https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/
- PlanetF1, "F1 2027 driver line-up" (updated ~26 November 2026): https://www.planetf1.com/news/f1-2027-driver-line-up-confirmed-grid
- The Hindu / Sportstar, "F1 2027 grid complete" (26–27 November 2026): https://sportstar.thehindu.com/motorsport/f1/formula-one-f1-2027-driver-lineups-full-grid-announced-changes-details/article71747278.ece
- Grande Prêmio, "F1 2027 grid complete" (26 November 2026): https://grandepremio.com/en/f1/f1-2027-grid-complete-all-22-drivers-and-11-teams-confirmed-after-haas-bearman-deal/
- Driver numbers: Pit Debrief, "2027 F1 grid: Drivers, car numbers and teams" (published 18 Nov 2026, updated 26 Nov 2026): https://www.pitdebrief.com/post/2027-f1-grid-drivers-and-their-car-numbers/
- Power units: 2027 Formula One World Championship entries table (Wikipedia, accessed 28 Nov 2026 — snapshot was ~57 days old and still listed Haas/Racing Bulls as TBA at that time, so use it only for power-unit mapping, not for driver confirmation): https://en.wikipedia.org/wiki/2027_Abu_Dhabi_Grand_Prix (search result pointed to the championship entries table)

**Grid completion timeline:** Haas was the last team to confirm, announcing Oliver Bearman's extension on Thursday 26 November 2026. That completed all 22 seats. The only driver-pairing change vs the start of 2026 is at Haas: Rafael Câmara replaces Esteban Ocon. Every other team keeps its 2026 pairing. Rafael Câmara is the only rookie (full-season debutant) on the 2027 grid.

| Team | Power unit | Driver | No. | Status / contract note | Source |
|---|---|---|---|---|---|
| McLaren | Mercedes | Lando Norris | 4 | Confirmed; contract to 2030 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| McLaren | Mercedes | Oscar Piastri | 81 | Confirmed; contract to 2028 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Ferrari | Ferrari | Charles Leclerc | 16 | Confirmed; multi-year beyond 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Ferrari | Ferrari | Lewis Hamilton | 44 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Red Bull | Red Bull Ford | Max Verstappen | 3 | Confirmed; contract to 2030 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Red Bull | Red Bull Ford | Isack Hadjar | 6 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Mercedes | Mercedes | George Russell | 63 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Mercedes | Mercedes | Kimi Antonelli | 12 | Confirmed; contract to 2027. Number caveat: #1 election TBD (see above) | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Aston Martin | Honda | Fernando Alonso | 14 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Aston Martin | Honda | Lance Stroll | 18 | Confirmed; rolling contract | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Alpine | Mercedes | Pierre Gasly | 10 | Confirmed; contract to 2028 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Alpine | Mercedes | Franco Colapinto | 43 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Haas | Ferrari | Oliver Bearman | 87 | Confirmed 26 Nov 2026; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Haas | Ferrari | Rafael Câmara | 50 | Confirmed; multi-year beyond 2027; only rookie on grid. Number #50 per driver's own announcement — see caveat above | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ ; number: https://racingnews365.com/rafael-camara-reveals-f1-race-number-after-haas-signing-announcement |
| Racing Bulls | Red Bull Ford | Liam Lawson | 30 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Racing Bulls | Red Bull Ford | Arvid Lindblad | 41 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Williams | Mercedes | Alex Albon | 23 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Williams | Mercedes | Carlos Sainz | 55 | Confirmed; multi-year beyond 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Audi | Audi | Nico Hülkenberg | 27 | Confirmed; contract to 2027 (Audi's second season, ex-Sauber transition completed in 2026) | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Audi | Audi | Gabriel Bortoleto | 5 | Confirmed; contract to 2027 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Cadillac | Ferrari | Sergio Pérez | 11 | Confirmed; contract to 2029 | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |
| Cadillac | Ferrari | Valtteri Bottas | 77 | Confirmed; contract to 2027 (option triggered Nov 2026) | https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/ |

**Power-unit map (for fantasy team/engine modelling):**
- Mercedes PU: Mercedes, McLaren, Williams, Alpine
- Ferrari PU: Ferrari, Haas, Cadillac
- Red Bull Ford PU: Red Bull, Racing Bulls
- Honda PU: Aston Martin (only)
- Audi PU: Audi (only, works team)
- All teams run Pirelli tyres.

**No TBD seats.** Do not add placeholder drivers. Reserve-driver note (not a race seat): Nikola Tsolov was confirmed as reserve driver for Red Bull and Racing Bulls for 2027 — do not list him as a race driver.

---

## 3. Sprint races for 2027 — CONFIRMED

**10 sprint weekends, up from 6 in 2026.** Confirmed in the same official 16 September 2026 F1/FIA calendar announcement.
Source: https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/

| Sprint round | Grand Prix | Date |
|---:|---|---|
| 1 | Bahrain GP | 12–14 Mar 2027 |
| 3 | Australian GP | 2–4 Apr 2027 |
| 4 | Japanese GP | 9–11 Apr 2027 |
| 7 | Canadian GP | 21–23 May 2027 |
| 8 | Monaco GP | 4–6 Jun 2027 |
| 10 | British GP | 2–4 Jul 2027 |
| 14 | Italian GP | 3–5 Sep 2027 |
| 21 | São Paulo GP | 5–7 Nov 2027 |
| 23 | Qatar GP | 3–5 Dec 2027 |
| 24 | Abu Dhabi GP | 10–12 Dec 2027 |

First-time sprint hosts: Bahrain, Australia, Japan, Monaco, Abu Dhabi. Returning sprint hosts: Montréal, Silverstone, Monza, São Paulo, Lusail.
**Sprint format (unchanged in structure):** Sprint Qualifying on Friday (SQ1 12 min / SQ2 10 min / SQ3 8 min) after a single 60-minute practice; Sprint race on Saturday (~100 km, ~30 min, no mandatory pit stop); Grand Prix Qualifying later on Saturday; Grand Prix on Sunday.
Source for format/points: https://www.motorsportmagazine.com/articles/single-seaters/f1/how-sprint-races-will-work-in-2027/

---

## 4. New 2027 regulations context

2027 is the **second year of the major regulation era introduced in 2026** (new smaller/nimbler chassis, new power units, active aerodynamics, sustainable fuel), not a brand-new rulebook. The FIA approved a two-stage power-unit rebalance for 2027–2028 after driver complaints in 2026 about energy management / "super-clipping" (cars running out of electrical energy mid-straight). For 2027 the combustion/electric split moves from ~53/47 to **58/42** in favour of the internal combustion engine: ICE maximum output rises from 400 kW to **420 kW** (via +5% fuel flow) while normal MGU-K deployment falls from 350 kW to **300 kW** (350 kW retained for overtake mode); energy recovery rises to 375 kW. Sources: Reuters, 10 June 2026 — https://www.reuters.com/sports/formula1/f1-details-reduced-electric-power-unit-changes-2027-2028-2026-06-10/ ; Motor Sport Magazine — https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-engine-regulations-how-and-why-the-power-unit-rules-are-changing/ ; Autosport (WMSC ratification) — https://www.autosport.com/f1/news/f1-revisits-wet-weather-boost-mode-as-fia-ratifies-rule-changes/10832646/

---

## 5. Confirmed 2027 rule / format changes affecting fantasy predictions

1. **10 sprints instead of 6 — the biggest fantasy impact.** Sprint points are unchanged in value (top 8: 8-7-6-5-4-3-2-1, total 36 points per sprint), but the pool grows from 216 points (6 sprints) to **360 points (10 sprints)** — an extra 144 points. A driver winning all 10 sprints would score 80 sprint points (vs 48 in 2026). Fantasy scoring must weight sprint weekends heavily, especially the season-opening Bahrain sprint and the closing Qatar + Abu Dhabi sprints, which could decide championships. Source: https://www.motorsportmagazine.com/articles/single-seaters/f1/how-sprint-races-will-work-in-2027/
2. **Shorter Grands Prix.** The F1 Commission agreed (21 September 2026, subject to WMSC approval) to cut the standard race distance from **305 km to 290 km** from 2027 — typically 2–3 laps fewer per race — because the higher fuel flow would otherwise require larger fuel tanks. This slightly reduces laps-led / lap-count-based fantasy opportunities and total race time. Source: https://www.channelnewsasia.com/sport/f1-commission-agrees-shorter-races-2027-6400641 ; https://www.autosport.com/f1/news/f1-approves-shorter-races-for-2027-to-fit-revised-power-unit-plan/10857799/
3. **Race-time limit change (agreed by F1 Commission, subject to WMSC approval).** The 3-hour maximum from race start to finish is removed; a hard stop time for disrupted races is introduced instead, while the 2-hour actual-racing limit remains. Minor effect on fantasy (fewer time-expired races), but note it in the rules model. Source: same as (2).
4. **Pre-season testing extended to 4 days** (24–27 February, Bahrain) — more pre-season data for fantasy form predictions, but no scoring impact. Source: https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/
5. **Heat Hazard declaration can now be split** between Sprint and Race (declared 24 hours prior) — affects driver cooling/ballast, negligible fantasy impact, noted for completeness. Source: https://www.autosport.com/f1/news/f1-revisits-wet-weather-boost-mode-as-fia-ratifies-rule-changes/10832646/
6. **No confirmed change to Grand Prix points (25-18-15-12-10-8-6-4-2-1) or to the sprint points scale** was found in the sources checked — do not invent a points change. If the app needs a points table, use the established GP + sprint scales above and flag them for re-verification against the final 2027 Sporting Regulations.
7. **Grid stability = predictable fantasy baseline.** Only one pairing change (Haas: Câmara in, Ocon out) and one rookie. Most fantasy value will come from power-unit pecking order shifts under the 58/42 rebalance (notably Mercedes-powered teams were reported strongest in 2026; Red Bull Ford is the unknown) — treat team performance as a prediction input, not a confirmed fact.

**Rumoured / NOT confirmed — do not use in the app:**
- Any driver move beyond the table in §2 (the grid is complete; there are no open seats to speculate on).
- Any calendar replacement for Middle East rounds (contingency only; China was reported as a possible alternative opener if Bahrain/Saudi Arabia could not go ahead — not a confirmed change).
- Any sprint-points or GP-points overhaul.

---

## 6. JSON-ready data sketch

```json
{
  "season": 2027,
  "races_total": 24,
  "sprint_total": 10,
  "testing": { "circuit": "Sakhir", "country": "Bahrain", "dates": "2027-02-24 to 2027-02-27" },
  "races_2027": [
    { "round": 1, "gp": "Bahrain Grand Prix", "circuit": "Sakhir", "country": "Bahrain", "date": "2027-03-14", "weekend": "2027-03-12 to 2027-03-14", "sprint": true, "status": "confirmed" },
    { "round": 2, "gp": "Saudi Arabian Grand Prix", "circuit": "Jeddah", "country": "Saudi Arabia", "date": "2027-03-21", "weekend": "2027-03-19 to 2027-03-21", "sprint": false, "status": "confirmed" },
    { "round": 3, "gp": "Australian Grand Prix", "circuit": "Melbourne", "country": "Australia", "date": "2027-04-04", "weekend": "2027-04-02 to 2027-04-04", "sprint": true, "status": "confirmed" },
    { "round": 4, "gp": "Japanese Grand Prix", "circuit": "Suzuka", "country": "Japan", "date": "2027-04-11", "weekend": "2027-04-09 to 2027-04-11", "sprint": true, "status": "confirmed" },
    { "round": 5, "gp": "Chinese Grand Prix", "circuit": "Shanghai", "country": "China", "date": "2027-04-18", "weekend": "2027-04-16 to 2027-04-18", "sprint": false, "status": "confirmed" },
    { "round": 6, "gp": "Miami Grand Prix", "circuit": "Miami", "country": "USA", "date": "2027-05-02", "weekend": "2027-04-30 to 2027-05-02", "sprint": false, "status": "confirmed" },
    { "round": 7, "gp": "Canadian Grand Prix", "circuit": "Montreal", "country": "Canada", "date": "2027-05-23", "weekend": "2027-05-21 to 2027-05-23", "sprint": true, "status": "confirmed" },
    { "round": 8, "gp": "Monaco Grand Prix", "circuit": "Monaco", "country": "Monaco", "date": "2027-06-06", "weekend": "2027-06-04 to 2027-06-06", "sprint": true, "status": "confirmed" },
    { "round": 9, "gp": "Portuguese Grand Prix", "circuit": "Portimao", "country": "Portugal", "date": "2027-06-20", "weekend": "2027-06-18 to 2027-06-20", "sprint": false, "status": "confirmed" },
    { "round": 10, "gp": "British Grand Prix", "circuit": "Silverstone", "country": "United Kingdom", "date": "2027-07-04", "weekend": "2027-07-02 to 2027-07-04", "sprint": true, "status": "confirmed" },
    { "round": 11, "gp": "Austrian Grand Prix", "circuit": "Spielberg", "country": "Austria", "date": "2027-07-11", "weekend": "2027-07-09 to 2027-07-11", "sprint": false, "status": "confirmed" },
    { "round": 12, "gp": "Belgian Grand Prix", "circuit": "Spa-Francorchamps", "country": "Belgium", "date": "2027-07-25", "weekend": "2027-07-23 to 2027-07-25", "sprint": false, "status": "confirmed" },
    { "round": 13, "gp": "Hungarian Grand Prix", "circuit": "Budapest", "country": "Hungary", "date": "2027-08-01", "weekend": "2027-07-30 to 2027-08-01", "sprint": false, "status": "confirmed" },
    { "round": 14, "gp": "Italian Grand Prix", "circuit": "Monza", "country": "Italy", "date": "2027-09-05", "weekend": "2027-09-03 to 2027-09-05", "sprint": true, "status": "confirmed" },
    { "round": 15, "gp": "Spanish Grand Prix", "circuit": "Madrid", "country": "Spain", "date": "2027-09-12", "weekend": "2027-09-10 to 2027-09-12", "sprint": false, "status": "confirmed" },
    { "round": 16, "gp": "Azerbaijan Grand Prix", "circuit": "Baku", "country": "Azerbaijan", "date": "2027-09-26", "weekend": "2027-09-24 to 2027-09-26", "sprint": false, "status": "confirmed" },
    { "round": 17, "gp": "Turkish Grand Prix", "circuit": "Istanbul", "country": "Turkiye", "date": "2027-10-03", "weekend": "2027-10-01 to 2027-10-03", "sprint": false, "status": "confirmed", "note": "Subject to FIA circuit homologation" },
    { "round": 18, "gp": "Singapore Grand Prix", "circuit": "Singapore", "country": "Singapore", "date": "2027-10-10", "weekend": "2027-10-08 to 2027-10-10", "sprint": false, "status": "confirmed" },
    { "round": 19, "gp": "United States Grand Prix", "circuit": "Austin", "country": "USA", "date": "2027-10-24", "weekend": "2027-10-22 to 2027-10-24", "sprint": false, "status": "confirmed" },
    { "round": 20, "gp": "Mexico City Grand Prix", "circuit": "Mexico City", "country": "Mexico", "date": "2027-10-31", "weekend": "2027-10-29 to 2027-10-31", "sprint": false, "status": "confirmed" },
    { "round": 21, "gp": "Sao Paulo Grand Prix", "circuit": "Sao Paulo", "country": "Brazil", "date": "2027-11-07", "weekend": "2027-11-05 to 2027-11-07", "sprint": true, "status": "confirmed" },
    { "round": 22, "gp": "Las Vegas Grand Prix", "circuit": "Las Vegas", "country": "USA", "date": "2027-11-20", "weekend": "2027-11-18 to 2027-11-20", "sprint": false, "status": "confirmed", "note": "Saturday race" },
    { "round": 23, "gp": "Qatar Grand Prix", "circuit": "Lusail", "country": "Qatar", "date": "2027-12-05", "weekend": "2027-12-03 to 2027-12-05", "sprint": true, "status": "confirmed" },
    { "round": 24, "gp": "Abu Dhabi Grand Prix", "circuit": "Yas Marina", "country": "United Arab Emirates", "date": "2027-12-12", "weekend": "2027-12-10 to 2027-12-12", "sprint": true, "status": "confirmed" }
  ],
  "drivers_2027": [
    { "team": "McLaren", "power_unit": "Mercedes", "driver": "Lando Norris", "number": 4, "status": "confirmed" },
    { "team": "McLaren", "power_unit": "Mercedes", "driver": "Oscar Piastri", "number": 81, "status": "confirmed" },
    { "team": "Ferrari", "power_unit": "Ferrari", "driver": "Charles Leclerc", "number": 16, "status": "confirmed" },
    { "team": "Ferrari", "power_unit": "Ferrari", "driver": "Lewis Hamilton", "number": 44, "status": "confirmed" },
    { "team": "Red Bull", "power_unit": "Red Bull Ford", "driver": "Max Verstappen", "number": 3, "status": "confirmed" },
    { "team": "Red Bull", "power_unit": "Red Bull Ford", "driver": "Isack Hadjar", "number": 6, "status": "confirmed" },
    { "team": "Mercedes", "power_unit": "Mercedes", "driver": "George Russell", "number": 63, "status": "confirmed" },
    { "team": "Mercedes", "power_unit": "Mercedes", "driver": "Kimi Antonelli", "number": 12, "status": "confirmed", "note": "#1 election TBD if he wins 2026 title" },
    { "team": "Aston Martin", "power_unit": "Honda", "driver": "Fernando Alonso", "number": 14, "status": "confirmed" },
    { "team": "Aston Martin", "power_unit": "Honda", "driver": "Lance Stroll", "number": 18, "status": "confirmed" },
    { "team": "Alpine", "power_unit": "Mercedes", "driver": "Pierre Gasly", "number": 10, "status": "confirmed" },
    { "team": "Alpine", "power_unit": "Mercedes", "driver": "Franco Colapinto", "number": 43, "status": "confirmed" },
    { "team": "Haas", "power_unit": "Ferrari", "driver": "Oliver Bearman", "number": 87, "status": "confirmed" },
    { "team": "Haas", "power_unit": "Ferrari", "driver": "Rafael Camara", "number": 50, "status": "confirmed", "note": "Rookie; some databases list 51 — verify vs FIA entry list" },
    { "team": "Racing Bulls", "power_unit": "Red Bull Ford", "driver": "Liam Lawson", "number": 30, "status": "confirmed" },
    { "team": "Racing Bulls", "power_unit": "Red Bull Ford", "driver": "Arvid Lindblad", "number": 41, "status": "confirmed" },
    { "team": "Williams", "power_unit": "Mercedes", "driver": "Alex Albon", "number": 23, "status": "confirmed" },
    { "team": "Williams", "power_unit": "Mercedes", "driver": "Carlos Sainz", "number": 55, "status": "confirmed" },
    { "team": "Audi", "power_unit": "Audi", "driver": "Nico Hulkenberg", "number": 27, "status": "confirmed" },
    { "team": "Audi", "power_unit": "Audi", "driver": "Gabriel Bortoleto", "number": 5, "status": "confirmed" },
    { "team": "Cadillac", "power_unit": "Ferrari", "driver": "Sergio Perez", "number": 11, "status": "confirmed" },
    { "team": "Cadillac", "power_unit": "Ferrari", "driver": "Valtteri Bottas", "number": 77, "status": "confirmed" }
  ],
  "sprint_points": { "1": 8, "2": 7, "3": 6, "4": 5, "5": 4, "6": 3, "7": 2, "8": 1 },
  "notes": [
    "No TBD races, sprints, teams or driver seats as of 28 Nov 2026.",
    "Turkiye subject to FIA circuit homologation.",
    "Middle East rounds carry a geopolitical contingency flag (see §1 caveats).",
    "Race distance 305km -> 290km agreed by F1 Commission 21 Sep 2026, subject to WMSC approval."
  ]
}
```

---

## Key sources (for re-verification before launch)

1. F1/FIA official 2027 calendar announcement (16 Sep 2026) — https://corp.formula1.com/2027-calendar-announced-with-10-sprint-events/
2. Formula1.com 2027 schedule — https://www.formula1.com/en/racing/2027
3. Motor Sport Magazine — 2027 driver line-ups complete (updated ~26 Nov 2026) — https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2027-driver-line-ups-latest-contract-news-and-rumours/
4. Motor Sport Magazine — How sprint races will work in 2027 — https://www.motorsportmagazine.com/articles/single-seaters/f1/how-sprint-races-will-work-in-2027/
5. Pit Debrief — 2027 grid, car numbers (18 Nov 2026, updated 26 Nov 2026) — https://www.pitdebrief.com/post/2027-f1-grid-drivers-and-their-car-numbers/
6. Reuters — 2027/2028 power-unit changes (10 Jun 2026) — https://www.reuters.com/sports/formula1/f1-details-reduced-electric-power-unit-changes-2027-2028-2026-06-10/
7. Channel News Asia / Autosport — shorter races 305→290 km, F1 Commission 21 Sep 2026 — https://www.channelnewsasia.com/sport/f1-commission-agrees-shorter-races-2027-6400641
8. Grande Prêmio / Sportstar — grid complete after Haas/Bearman, 26 Nov 2026 — https://grandepremio.com/en/f1/f1-2027-grid-complete-all-22-drivers-and-11-teams-confirmed-after-haas-bearman-deal/
