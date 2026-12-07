// Driver timing code — the 3-letter code the PDF's "Your weekend"
// checklist shows (POLE VER, FASTEST LAP NOR). The 2027 data carries
// no `code` field, so this derives it from the surname, diacritics
// stripped (Câmara → CAM, Hülkenberg → HUL). The full 22-driver
// mapping is pinned in driverCode.test.ts — a wrong derivation (or a
// surname collision) fails there, not in the UI.
import type { Driver2027 } from '../data/season2027'

export function driverCode(driver: Pick<Driver2027, 'name'>): string {
  const surname = driver.name.trim().split(/\s+/).slice(-1)[0] ?? ''
  const ascii = surname.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return ascii.slice(0, 3).toUpperCase()
}
