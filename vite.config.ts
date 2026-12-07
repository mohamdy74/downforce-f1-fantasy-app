import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Capacitor serves the built web app from a local origin, so use a relative
// base so assets resolve both on the web preview and inside the Android app.

/** B-02: a build without VITE_SUPABASE_* silently compiles sign-in
    out of the app (Vite inlines the env as undefined, the lazy
    Supabase import becomes dead code and the bundler drops the whole
    module — the shipped APK then has no auth at all, with a green
    build). Fail the production build instead — unless
    VITE_ALLOW_DEMO=1 explicitly asks for a demo-only build.
    Build-only (apply: 'build'): the dev server still runs without
    env vars. CI supplies the secrets, so CI stays green. The env
    comes from process.env (CI) or the .env files (local) — either
    source counts. `envDir` is injectable for tests. */
export function requireSupabaseEnv(mode: string, envDir = process.cwd()): Plugin {
  return {
    name: 'downforce-require-supabase-env',
    apply: 'build',
    buildStart() {
      const fileEnv = loadEnv(mode, envDir, '')
      const has = (key: string) => Boolean(process.env[key]) || Boolean(fileEnv[key])
      if (process.env.VITE_ALLOW_DEMO === '1' || fileEnv.VITE_ALLOW_DEMO === '1') return
      if (!has('VITE_SUPABASE_URL') || !has('VITE_SUPABASE_ANON_KEY')) {
        throw new Error(
          'Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — set them in .env (or CI secrets), or VITE_ALLOW_DEMO=1 for a demo-only build. Without them the build silently compiles sign-in out of the app.',
        )
      }
    },
  }
}

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), requireSupabaseEnv(mode)],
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
}))
