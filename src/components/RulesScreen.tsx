// Rules screen — semantic color coding for scores, scannable max-points card,
// and consistent SPRINT pill labeling.

import { MAX_GP_POINTS, MAX_SPRINT_POINTS, MAX_SPRINT_WEEKEND_POINTS, NO_TOP10_PENALTY, PERFECT_WEEKEND_POINTS, POLE_POINTS, FASTEST_LAP_POINTS, DNF_POINTS, TOP10_EXACT_POINTS, SCORING_BONUSES, SCORING_SPRINT, SCORING_TOP10 } from '../lib/scoring'
import { SectionHead } from './ui'
import { ScreenTitle } from './ScreenTitle'
import { StatusPill } from './StatusPill'
import { IconChevronLeft } from './icons'
import { t, useLang } from '../lib/i18n'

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
      <span className={`num df-ltr shrink-0 text-base font-bold ${scoreColorClass(pts, gold)}`}>{pts}</span>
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
  const { lang, isAr } = useLang()
  return (
    <div className="space-y-3">
      <div>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to previous screen"
          className="press tap-target btn-quiet flex items-center gap-1 px-3"
        >
          <span className={isAr ? 'df-flip-rtl inline-flex' : 'inline-flex'}><IconChevronLeft /></span> {t('common.back', lang)}
        </button>
      </div>
      <ScreenTitle>{t('rules.title', lang)}</ScreenTitle>
      <p className="text-sm2 leading-relaxed text-muted">
        {t('rules.intro', lang)}
      </p>
      <p className="text-sm2 leading-relaxed text-muted">{t('rules.season', lang)}</p>

      <RulesCard title={t('rules.top10Card', lang)}>
        <div className="divide-y divide-line">
          {SCORING_TOP10.map((row) => (
            <PointsRow key={row.rules} label={row.rules} pts={row.pts} />
          ))}
        </div>
      </RulesCard>

      <RulesCard title={t('rules.bonusCard', lang)}>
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

      <RulesCard title={t('rules.lockCard', lang)}>
        <div className="space-y-2.5 text-sm2 leading-relaxed text-muted">
          <p>{t('rules.lock1', lang)}</p>
          <p>{t('rules.lock2', lang)}</p>
          <p>{t('rules.lock3', lang)}</p>
        </div>
      </RulesCard>

      <RulesCard title={t('rules.maxCard', lang)}>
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
        <h2 className="text-xl2 leading-tight">{t('rules.sprintTitle', lang)}</h2>
        <StatusPill tone="muted-outline">SPRINT</StatusPill>
      </div>
      <p className="text-sm2 leading-relaxed text-muted">
        {t('rules.sprintIntro', lang)}
      </p>
      <p className="text-sm2 leading-relaxed text-muted">2027 has 10 sprint weekends — the most ever.</p>

      <RulesCard title={t('rules.sprintPointsCard', lang)}>
        <div className="divide-y divide-line">
          {SCORING_SPRINT.map((row) => (
            <PointsRow key={row.rules} label={row.rules} pts={row.pts} />
          ))}
        </div>
      </RulesCard>

      <RulesCard title={t('rules.sprintLockCard', lang)}>
        <div className="space-y-2.5 text-sm2 leading-relaxed text-muted">
          <p>{t('rules.sprintLock1', lang)}</p>
          <p>{t('rules.sprintLock2', lang)}</p>
          <p>{t('rules.sprintLock3', lang)}</p>
        </div>
      </RulesCard>
    </div>
  )
}
