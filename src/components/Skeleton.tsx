// Designed skeleton loading states — one per lazy screen, mirroring
// the real screen's layout (title, cards, rows) in the website's
// visual language (solid panels, hairline borders, shimmer sweep).
// Shown as the Suspense fallback while the screen chunk loads, so no
// tab ever shows a blank page or a bare "Loading…" line. The shapes
// are aria-hidden (they carry no information); a visually hidden
// "Loading…" is announced instead.

import type { ReactNode } from 'react'

/** One shimmer block. */
function Bar({ className }: { className: string }) {
  return <div className={`skel ${className}`} aria-hidden="true" />
}

/** A skeleton row in the tower-row shape. */
function Row({ className = '' }: { className?: string }) {
  return <div className={`skel h-16 w-full ${className}`} aria-hidden="true" />
}

function ScreenSkeleton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-4" role="status" aria-label={label}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  )
}

/** Title bar in the ScreenTitle shape. */
function TitleBar({ width = 'w-40' }: { width?: string }) {
  return <Bar className={`h-7 ${width}`} />
}

/** Predict: GP/Sprint tabs, Action Needed banner, pole section, grid rows. */
export function PredictSkeleton() {
  return (
    <ScreenSkeleton label="Loading prediction screen">
      <TitleBar width="w-44" />
      <div className="flex gap-2">
        <Bar className="h-12 flex-1" />
        <Bar className="h-12 flex-1" />
      </div>
      <div className="carbon-panel space-y-3 p-4">
        <Bar className="h-5 w-48" />
        <Bar className="h-8 w-3/4" />
        <Bar className="h-12 w-full" />
      </div>
      <div className="carbon-panel space-y-3 p-4">
        <Bar className="h-4 w-32" />
        <Bar className="h-6 w-56" />
        <Row className="h-12" />
        <Row className="h-12" />
        <Row className="h-12" />
      </div>
    </ScreenSkeleton>
  )
}

/** Weekend: round chips, big track card, session rows. */
export function WeekendSkeleton() {
  return (
    <ScreenSkeleton label="Loading weekend screen">
      <TitleBar width="w-40" />
      <div className="flex gap-2">
        <Bar className="h-12 w-14 rounded-full" />
        <Bar className="h-12 w-14 rounded-full" />
        <Bar className="h-12 w-14 rounded-full" />
        <Bar className="h-12 w-14 rounded-full" />
      </div>
      <div className="carbon-panel space-y-3 p-4">
        <Bar className="h-64 w-full" />
        <Bar className="h-4 w-24" />
        <Bar className="h-4 w-3/4" />
      </div>
      <Row />
      <Row />
      <Row />
      <Row />
    </ScreenSkeleton>
  )
}

/** Standings: League/Drivers pills, podium rows, leaderboard rows. */
export function StandingsSkeleton() {
  return (
    <ScreenSkeleton label="Loading standings screen">
      <TitleBar width="w-48" />
      <div className="flex gap-2">
        <Bar className="h-12 w-28 rounded-full" />
        <Bar className="h-12 w-28 rounded-full" />
      </div>
      <div className="space-y-2">
        <Bar className="h-[76px] w-full rounded-lg" />
        <Bar className="h-[76px] w-full rounded-lg" />
        <Bar className="h-[76px] w-full rounded-lg" />
        <Row />
        <Row />
        <Row />
      </div>
    </ScreenSkeleton>
  )
}

/** 1v1: two name cards + VS, stat cards, round rows. */
export function H2HSkeleton() {
  return (
    <ScreenSkeleton label="Loading 1v1 screen">
      <TitleBar width="w-24" />
      <div className="flex items-center gap-2">
        <Bar className="h-20 flex-1 rounded-lg" />
        <Bar className="h-8 w-10" />
        <Bar className="h-20 flex-1 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Bar className="h-20 rounded-lg" />
        <Bar className="h-20 rounded-lg" />
      </div>
      <div className="space-y-2">
        <Row className="h-14" />
        <Row className="h-14" />
        <Row className="h-14" />
        <Row className="h-14" />
      </div>
    </ScreenSkeleton>
  )
}

/** Results: intro card + round rows. */
export function ResultsSkeleton() {
  return (
    <ScreenSkeleton label="Loading results screen">
      <TitleBar width="w-36" />
      <div className="carbon-panel space-y-3 p-4">
        <Bar className="h-5 w-56" />
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-2/3" />
      </div>
      <div className="space-y-2">
        <Row className="h-14" />
        <Row className="h-14" />
        <Row className="h-14" />
        <Row className="h-14" />
        <Row className="h-14" />
      </div>
    </ScreenSkeleton>
  )
}

/** Profile: YOUR PROFILE card, DISPLAY NAME card, account card. */
export function ProfileSkeleton() {
  return (
    <ScreenSkeleton label="Loading profile screen">
      <div className="carbon-panel space-y-3 p-4 text-center">
        <Bar className="mx-auto h-24 w-24 rounded-lg" />
        <Bar className="mx-auto h-7 w-48" />
        <Bar className="mx-auto h-4 w-3/4" />
        <Bar className="mx-auto h-4 w-2/3" />
        <Bar className="mx-auto h-12 w-full" />
      </div>
      <div className="carbon-panel space-y-3 p-4">
        <Bar className="h-5 w-40" />
        <Bar className="h-12 w-full" />
        <Bar className="h-4 w-full" />
      </div>
      <div className="carbon-panel space-y-3 p-4">
        <Bar className="h-5 w-36" />
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-2/3" />
      </div>
    </ScreenSkeleton>
  )
}

/** Rules: scannable section cards. */
export function RulesSkeleton() {
  return (
    <ScreenSkeleton label="Loading rules screen">
      <TitleBar width="w-28" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="carbon-panel space-y-3 p-4">
          <Bar className="h-6 w-52" />
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-1/2" />
        </div>
      ))}
    </ScreenSkeleton>
  )
}
