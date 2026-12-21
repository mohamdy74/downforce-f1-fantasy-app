// Rules screen — semantic color coding for scores, scannable max-points card,
// and consistent SPRINT pill labeling.

import { MAX_GP_POINTS, MAX_SPRINT_POINTS, MAX_SPRINT_WEEKEND_POINTS, NO_TOP10_PENALTY, PERFECT_WEEKEND_POINTS, POLE_POINTS, FASTEST_LAP_POINTS, DNF_POINTS, TOP10_EXACT_POINTS, SCORING_BONUSES, SCORING_SPRINT, SCORING_TOP10 } from '../lib/scoring'
import { SectionHead } from './ui'
import { ScreenTitle } from './ScreenTitle'
import { StatusPill } from './StatusPill'
import { IconChevronLeft } from './icons'

function scoreColorClass(pts: string, gold = false): string {
  if (gold) return 'text-gold-text'
  if (pts.startsWith('−') || pts.startsWith('-')) return 'text-danger'
  if (pts.startsWith('+')) return 'text-success'
  if (pts === '0' || pts.startsWith('0 ')) return 'text-muted'
  return 'text-ink'
}

function PointsRow({ label, pts, gold = false }: { label: string; pts: string; gold?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
      <span className="text-sm2 text-muted">{label}</span>
      <span className={`num shrink-0 text-base font-bold ${scoreColorClass(pts, gold)}`}>{pts}</span>
    </div>
  )
}

function RulesCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="carbon-panel p-3.5">
      <SectionHead>{title}</SectionHead>
      {children}
    </section>
  )
}

export function RulesScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="space-y-3">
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
      <p className="text-sm2 leading-relaxed text-muted">
        Predict the Top 10, plus three bonus picks — pole, fastest lap and DNF. Points are awarded after the chequered flag.
      </p>
      <p className="text-sm2 leading-relaxed text-muted">2027 season: 24 rounds · 10 sprint weekends.</p>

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
            <PointsRow
              key={row.rules}
              label={row.rules}
              pts={row.pts}
              gold={row.pts === `+${PERFECT_WEEKEND_POINTS}`}
            />
          ))}
        </div>
        <p className="mt-3 text-xs2 leading-relaxed text-muted">DNF pick excludes Cadillac and Aston Martin drivers.</p>
      </RulesCard>

      <RulesCard title="Lock deadlines">
        <div className="space-y-2.5 text-sm2 leading-relaxed text-muted">
          <p>Pole position pick closes when qualifying starts.</p>
          <p>Top 10, fastest lap and DNF picks close when the race starts.</p>
          <p>Locking is automatic — late or missing picks are not accepted.</p>
        </div>
      </RulesCard>

      <RulesCard title="Max points per weekend">
        <div className="divide-y divide-line">
          <PointsRow label="Perfect Top 10 (10 × +3)" pts={`+${10 * TOP10_EXACT_POINTS}`} />
          <PointsRow label="Pole + Fastest lap + DNF" pts={`+${POLE_POINTS + FASTEST_LAP_POINTS + DNF_POINTS}`} />
          <PointsRow label="Perfect weekend bonus (replaces +10)" pts={`+${PERFECT_WEEKEND_POINTS}`} gold />
          <PointsRow label="Standard weekend max" pts={`${MAX_GP_POINTS}`} />
          <PointsRow label={`Sprint weekend max (+${MAX_SPRINT_POINTS})`} pts={`${MAX_SPRINT_WEEKEND_POINTS}`} />
          <PointsRow label="Top 10 not submitted" pts={`−${NO_TOP10_PENALTY}`} />
        </div>
      </RulesCard>

      <div className="flex items-center gap-2 pt-2">
        <h2 className="text-xl2 leading-tight">Sprint weekends</h2>
        <StatusPill tone="muted-outline">SPRINT</StatusPill>
      </div>
      <p className="text-sm2 leading-relaxed text-muted">
        On sprint weekends, Sprint mode appears in Predict. You predict the first 8 sprint positions (exact only) plus the sprint pole. Sprint points add directly to that round&apos;s total.
      </p>
      <p className="text-sm2 leading-relaxed text-muted">2027 has 10 sprint weekends — the most ever.</p>

      <RulesCard title="Sprint points">
        <div className="divide-y divide-line">
          {SCORING_SPRINT.map((row) => (
            <PointsRow key={row.rules} label={row.rules} pts={row.pts} />
          ))}
        </div>
      </RulesCard>

      <RulesCard title="Sprint lock deadlines">
        <div className="space-y-2.5 text-sm2 leading-relaxed text-muted">
          <p>Sprint pole pick closes when sprint qualifying starts.</p>
          <p>Sprint top 8 picks close when the sprint starts.</p>
          <p>The sprint pole is a separate pick, saved on its own.</p>
        </div>
      </RulesCard>
    </div>
  )
}
