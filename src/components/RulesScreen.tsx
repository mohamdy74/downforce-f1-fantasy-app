// Rules screen — the league rules as cards, adapted from the website's
// Rules page (user screenshots, 2026-11-28) to the 2027 season and the
// app's own style: gold-italic section titles via SectionHead (h2 is
// Archivo 800 italic uppercase), hairline dividers, tabular gold points.
// Every number traces to docs/SCORING.md (verified against the website's
// scoring code, 2026-11-28) — nothing was invented. Wording adapted to
// the app only where the website refers to website UI ("a Sprint tab
// appears" → Sprint mode in Predict). Opens from the header menu, never
// from the bottom nav; the back button returns to the previous screen.

import { SectionHead } from './ui'
import { ScreenTitle } from './ScreenTitle'
import { IconChevronLeft } from './icons'

function PointsRow({ label, pts }: { label: string; pts: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <span className="text-[15px] text-muted">{label}</span>
      <span className="num shrink-0 text-base font-bold text-gold">{pts}</span>
    </div>
  )
}

function RulesCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel rounded-2xl border border-line p-5">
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
      <ScreenTitle direction="at">Rules</ScreenTitle>
      <p className="text-[15px] leading-relaxed text-muted">
        Predict the Top 10, plus three bonus picks — pole, fastest lap and DNF. Points are awarded after the chequered flag.
      </p>
      <p className="text-[15px] leading-relaxed text-muted">2027 season: 24 rounds · 10 sprint weekends.</p>

      <RulesCard title="Top 10 accuracy">
        <div className="divide-y divide-line">
          <PointsRow label="Exact position" pts="+3" />
          <PointsRow label="1 position off" pts="+2" />
          <PointsRow label="2 positions off" pts="+1" />
          <PointsRow label="3 positions off" pts="−1" />
          <PointsRow label="4 positions off" pts="−2" />
          <PointsRow label="5 or more off" pts="−3" />
        </div>
      </RulesCard>

      <RulesCard title="Bonuses &amp; penalty">
        <div className="divide-y divide-line">
          <PointsRow label="Pole position" pts="+3" />
          <PointsRow label="Fastest lap" pts="+3" />
          <PointsRow label="DNF pick" pts="+1" />
          <PointsRow label="Perfect top 10" pts="+10" />
          <PointsRow label="Perfect weekend (total bonus)" pts="+15" />
          <PointsRow label="No predictions submitted" pts="−15" />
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
          30 from a perfect top 10, 3 for pole, 3 for fastest lap, 1 for a DNF and 15 for a perfect weekend — 52 in total.
        </p>
      </RulesCard>

      <h2 className="pt-2 text-[22px] leading-tight">Sprint weekends</h2>
      <p className="text-[15px] leading-relaxed text-muted">
        On sprint weekends, Sprint mode appears in Predict. You predict the first 8 sprint positions (a position only scores when it is exactly right) plus the sprint pole. Sprint points are added to that round&apos;s total.
      </p>
      <p className="text-[15px] leading-relaxed text-muted">2027 has 10 sprint weekends — the most ever.</p>

      <RulesCard title="Sprint points">
        <div className="divide-y divide-line">
          <PointsRow label="Exact position in the sprint top 8" pts="+1 each" />
          <PointsRow label="Sprint pole position" pts="+1" />
          <PointsRow label="Any other position" pts="0" />
          <PointsRow label="Maximum per sprint" pts="9" />
          <PointsRow label="No sprint picks submitted" pts="0 (no penalty)" />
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
