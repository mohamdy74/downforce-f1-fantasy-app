// Weekend checklist — unified green completion semantics, tinted check badges,
// optional maxPoints badge in the header, and deep links to each Predict section.
import type { PredictMode, WeekendChecklist as Checklist } from '../lib/predict'
import { t, useLang } from '../lib/i18n'
import { IconCheck, IconChevronRight } from './icons'

interface Item {
  label: string
  mode: PredictMode
  done: boolean
  value: string
}

export function WeekendChecklist({ sprint, checklist, maxPoints, onPick, onRules, compact = false }: {
  sprint: boolean
  checklist: Checklist
  maxPoints?: number
  onPick: (mode: PredictMode) => void
  onRules: () => void
  compact?: boolean
}) {
  const { lang, isAr } = useLang()
  const np = t('checklist.notPicked', lang)
  const items: Item[] = [
    { label: t('checklist.pole', lang), mode: 'pole', done: checklist.poleCode !== null, value: checklist.poleCode ?? np },
    { label: t('checklist.top10', lang), mode: 'race', done: checklist.top10Count === 10, value: checklist.top10Count > 0 ? `${checklist.top10Count} / 10` : np },
    { label: t('checklist.fl', lang), mode: 'bonus', done: checklist.flCode !== null, value: checklist.flCode ?? np },
    { label: t('checklist.dnf', lang), mode: 'bonus', done: checklist.dnfCode !== null, value: checklist.dnfCode ?? np },
    ...(sprint
      ? [
          { label: t('checklist.sprintPole', lang), mode: 'sprintPole' as const, done: checklist.sprintPoleCode !== null, value: checklist.sprintPoleCode ?? np },
          { label: t('checklist.sprintTop8', lang), mode: 'sprint' as const, done: checklist.top8Count === 8, value: checklist.top8Count > 0 ? `${checklist.top8Count} / 8` : np },
        ]
      : []),
  ]
  const doneCount = items.filter((i) => i.done).length
  const pct = items.length > 0 ? doneCount / items.length : 0
  return (
    <section className="carbon-panel p-3.5" aria-label="Weekend checklist">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base">{t('checklist.title', lang)}</h2>
        <div className="flex shrink-0 items-center gap-2">
          {maxPoints !== undefined && (
            <span className="pts-badge">{isAr ? `${maxPoints} ${t('checklist.maxPts', lang)}` : `${maxPoints} PTS MAX`}</span>
          )}
          <span className="font-numbers text-sm font-bold text-ink" aria-label={`${doneCount} of ${items.length} picks saved`}>
            {doneCount}/{items.length}
          </span>
        </div>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-raised" aria-hidden="true">
        <div
          className="h-full w-full origin-left rounded-full bg-success transition-transform duration-200"
          style={{ transform: `scaleX(${pct})` }}
        />
      </div>
      <ul className={compact ? 'mt-1 divide-y divide-line' : 'mt-2 divide-y divide-line'}>
        {items.map((item) => (
          <li key={item.label}>
            <button
              type="button"
              onClick={() => onPick(item.mode)}
              aria-label={`${item.label}: ${item.done ? `saved, ${item.value}` : item.value} — open in Predict`}
              className={`press flex min-h-11 w-full items-center justify-between gap-2 text-start ${compact ? 'py-1' : 'py-2'}`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${item.done ? 'border-success/40 bg-success/15 text-success' : 'border-line bg-transparent'}`}
                  aria-hidden="true"
                >
                  {item.done ? <IconCheck /> : null}
                </span>
                <span className="truncate text-sm font-bold uppercase tracking-wide text-ink">{item.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <span className={`font-numbers df-ltr text-sm font-bold ${item.done ? 'text-ink' : 'text-muted'}`}>{item.value}</span>
                <span className={`text-muted ${isAr ? 'df-flip-rtl' : ''}`} aria-hidden="true"><IconChevronRight /></span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onRules}
        className="press tap-target mt-1 flex items-center gap-1 text-sm font-bold text-f1red-text"
      >
        {t('checklist.howScoring', lang)} {isAr ? '←' : '→'}
      </button>
    </section>
  )
}
