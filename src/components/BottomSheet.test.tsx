// Dec 7 P3-14: the shared bottom-sheet shell — one component for the
// four sheets that used to copy-paste the same overlay, backdrop,
// drag handle and header row.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { BottomSheet } from './BottomSheet'

describe('BottomSheet (Dec 7 P3-14)', () => {
  it('renders the dialog with label, children and backdrop close', () => {
    const html = renderToString(
      createElement(BottomSheet, {
        label: 'Pick a driver',
        onClose: () => {},
        sheetRef: { current: null },
        children: 'sheet body',
      }),
    )
    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-label="Pick a driver"')
    expect(html).toContain('<h3 class="text-base">Pick a driver</h3>')
    expect(html).toContain('sheet body')
    expect(html).toContain('aria-label="Close Pick a driver picker"')
    expect(html).toContain('aria-label="Close picker"')
  })

  it('honours explicit close labels (HeaderMenu says "Close menu")', () => {
    const html = renderToString(
      createElement(BottomSheet, {
        label: 'Menu',
        onClose: () => {},
        sheetRef: { current: null },
        closeLabel: 'Close menu',
        dismissLabel: 'Close menu',
        children: 'menu',
      }),
    )
    expect(html).toContain('aria-label="Close menu"')
    expect(html).not.toContain('Close picker')
  })
})
