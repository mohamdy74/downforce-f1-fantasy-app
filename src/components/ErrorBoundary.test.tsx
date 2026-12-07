// QA-01: error boundary (TDD — written before the component exists).
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { ErrorBoundary } from './ErrorBoundary'

describe('ErrorBoundary', () => {
  it('derives an error state from a render error', () => {
    expect(ErrorBoundary.getDerivedStateFromError(new Error('boom'))).toEqual({
      hasError: true,
      error: expect.any(Error),
    })
  })

  it('renders its children when nothing throws', () => {
    const html = renderToString(
      createElement(ErrorBoundary, null, createElement('p', null, 'Predict content')),
    )
    expect(html).toContain('Predict content')
  })

  it('renders a fallback with a retry action instead of a blank page', () => {
    const boundary = new ErrorBoundary({ children: createElement('p', null, 'child') })
    boundary.state = { hasError: true, error: new Error('a.map is not a function') }
    const html = renderToString(boundary.render())
    expect(html).toContain('Something went wrong')
    expect(html).toContain('Try again')
    expect(html).not.toContain('child')
  })
})
