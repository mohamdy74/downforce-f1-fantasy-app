// Dec 7 P3-15 + P3-9: the shared alert box — one radius (rounded-md),
// one padding, danger tokens, for the Predict save error and the
// Profile sign-in/name errors.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { AlertBox } from './AlertBox'

describe('AlertBox (Dec 7 P3-15)', () => {
  it('renders children with the shared alert styling', () => {
    const html = renderToString(createElement(AlertBox, { children: 'Something went wrong' }))
    expect(html).toContain('Something went wrong')
    expect(html).toContain('rounded-md')
    expect(html).toContain('border-l-4')
    expect(html).toContain('text-danger')
  })

  it('passes role and id through (alert announcement + aria-describedby)', () => {
    const html = renderToString(
      createElement(AlertBox, { role: 'alert', id: 'display-name-error', children: 'Enter a name' }),
    )
    expect(html).toContain('role="alert"')
    expect(html).toContain('id="display-name-error"')
  })
})
