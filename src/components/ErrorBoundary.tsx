// QA-01: React error boundary. A corrupt value (or any render bug)
// must degrade to this fallback, never a blank app — the audit's
// live-proven white-screen had no boundary anywhere. "Try again"
// resets the boundary (re-renders the screen); "Reload" reloads the
// page. The boundary wraps only <main> in App.tsx, so the header and
// bottom nav stay mounted.

import { Component, type ReactNode } from 'react'

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error) {
    // Log for diagnosis; the UI stays usable via the fallback below.
    console.error('Downforce screen crashed:', error)
  }

  private retry = () => {
    this.setState({ hasError: false, error: null })
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="space-y-4 px-1 py-6 text-center" role="alert">
        <p className="text-xl font-bold text-ink">Something went wrong</p>
        <p className="text-sm leading-relaxed text-muted">
          This screen couldn&apos;t load. Your saved picks are safe — try again, or reload the app.
        </p>
        <div className="flex justify-center gap-2">
          <button type="button" onClick={this.retry} className="press tap-target btn-primary px-4">
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="press tap-target btn-quiet px-4"
          >
            Reload
          </button>
        </div>
      </div>
    )
  }
}
