import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Node env only — no jsdom. Component render proof (if any) uses
    // react-dom/server renderToString, which works in node.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
