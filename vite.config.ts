import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Capacitor serves the built web app from a local origin, so use a relative
// base so assets resolve both on the web preview and inside the Android app.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  // FE-04 (chunk-split part only): split the big vendors out of the main
  // chunk so the first parse unit shrinks. Function form, so the whole
  // package families move (incl. react-dom/client + react/jsx-runtime,
  // which the array form misses — they are separate module ids).
  // Supabase is LAZY (src/lib/supabase.ts dynamic-imports it on first
  // auth use): the 'supabase-vendor' entry below only names the chunk
  // the dynamic import lands in — it is NOT fetched on first load.
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react/') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'react-vendor'
          }
          if (id.includes('node_modules/@supabase/')) {
            return 'supabase-vendor'
          }
          return undefined
        },
      },
    },
  },
})
