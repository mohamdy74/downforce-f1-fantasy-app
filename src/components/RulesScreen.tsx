// Rules screen — the league rules as cards, adapted from the website's
// Rules page (user screenshots, 2026-11-28) to the 2027 season and the
// app's own style: scannable sections with a real scoring table (the
// website's Rules is a prose wall — not copied), hairline dividers,
// tabular points. Every number traces to docs/SCORING.md (verified
// against the website's scoring code, 2026-11-28) — nothing was
// invented — and comes from the single source in src/lib/scoring.ts,
// shared with the Home grid. Wording adapted to the app only where the
// website refers to website UI ("a Sprint tab appears" → Sprint mode in
// Predict). Opens from the header menu, never from the bottom nav; the
// back button returns to the previous screen.

import { MAX_GP_POINTS, MAX_SPRINT_POINTS, MAX_SPRINT_WEEKEND_POINTS, NO_TOP10_PENALTY, PERFECT_TOP10_POINTS, PERFECT_WEEKEND_POINTS, SCORING_BONUSES, SCORING_SPRINT, SCORING_TOP10 } from '../lib/scoring'
import { SectionHead } from './ui'
import { ScreenTitle } from './ScreenTitle'
import { IconChevronLeft } from './icons'

function PointsRow({ label, pts }: { label: string; pts: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
      <span className="text-[15px] text-muted">{label}</span>
      <span className="num shrink-0 text-base font-bold text-ink">{pts}</span>
    </div>
  )
}

function RulesCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-4">
      <SectionHead>{title}</SectionHead>
      {children}
    </section>
  )
}

export function RulesScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="space-y-4">
      <div>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to previous screen"
          className="press tap-target btn-quiet flex items-center gap-1 px-3"
        >
          <IconChevronLeft /> Back
        </button>
      </div>
      <ScreenTitle>Rules</ScreenTitle>
      <p className="text-[15px] leading-relaxed text-muted">
        Predict the Top 10, plus three bonus picks — pole, fastest lap and DNF. Points are awarded after the chequered flag.
      </p>
      <p className="text-[15px] leading-relaxed text-muted">2027 season: 24 rounds · 10 sprint weekends.</p>

      <RulesCard title="Top 10 accuracy">
        <div className="divide-y divide-line">
          {SCORING_TOP10.map((row) => (
            <PointsRow key={row.rules} label={row.rules} pts={row.pts} />
          ))}
        </div>
      </RulesCard>

      <RulesCard title="Bonuses &amp; penalty">
        <div className="divide-y divide-line">
          {SCORING_BONUSES.map((row) => (
            <PointsRow key={row.rules} label={row.rules} pts={row.pts} />
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">DNF pick excludes Cadillac and Aston Martin drivers.</p>
      </RulesCard>

      <RulesCard title="Lock deadlines">
        <div className="space-y-3 text-[15px] leading-relaxed text-muted">
          <p>Pole position pick closes when qualifying starts.</p>
          <p>Top 10, fastest lap and DNF picks close when the race starts.</p>
          <p>Locking is automatic — late or missing picks are not accepted.</p>
        </div>
      </RulesCard>

      <RulesCard title="Max points per weekend">
        <p className="text-[15px] leading-relaxed text-muted">
          30 from a perfect top 10, 3 for pole, 3 for fastest lap, 1 for a DNF and 15 for a perfect weekend — {MAX_GP_POINTS} in total. The +{PERFECT_WEEKEND_POINTS} perfect-weekend bonus replaces the +{PERFECT_TOP10_POINTS} perfect-Top-10 bonus — they never stack. Not submitting the Top 10 costs −{NO_TOP10_PENALTY}.
        </p>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          On a sprint weekend the maximum is {MAX_SPRINT_WEEKEND_POINTS} ({MAX_GP_POINTS} + {MAX_SPRINT_POINTS} sprint points).
        </p>
      </RulesCard>

      <h2 className="pt-2 text-[22px] leading-tight">Sprint weekends</h2>
      <p className="text-[15px] leading-relaxed text-muted">
        On sprint weekends, Sprint mode appears in Predict. You predict the first 8 sprint positions (a position only scores when it is exactly right) plus the sprint pole. Sprint points are added to that round&apos;s total.
      </p>
      <p className="text-[15px] leading-relaxed text-muted">2027 has 10 sprint weekends — the most ever.</p>

      <RulesCard title="Sprint points">
        <div className="divide-y divide-line">
          {SCORING_SPRINT.map((row) => (
            <PointsRow key={row.rules} label={row.rules} pts={row.pts} />
          ))}
        </div>
      </RulesCard>

      <RulesCard title="Sprint lock deadlines">
        <div className="space-y-3 text-[15px] leading-relaxed text-muted">
          <p>Sprint pole pick closes when sprint qualifying starts.</p>
          <p>Sprint top 8 picks close when the sprint starts.</p>
          <p>The sprint pole is a separate pick, saved on its own.</p>
        </div>
      </RulesCard>
    </div>
  )
}
