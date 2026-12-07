import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.downforce.fantasy',
  appName: 'Downforce F1 Fantasy',
  webDir: 'dist',
  // WebView background while the page loads: the smoked-slate base,
  // exactly the splash image's own background (#10121a — measured from
  // splash.png corners), so launch never shows the default white.
  backgroundColor: '#10121a',
  // The native splash stays up until the app's first real paint:
  // launchAutoHide false + SplashScreen.hide() in main.tsx after the
  // first frame. Without this the system splash hides at the WebView's
  // first frame — the bare page (prism gradient, empty #root, 86 kB JS
  // still parsing) — and the gradient flashes before content appears.
  // The splash image itself (splash.png) is untouched.
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
    },
  },
  // Package name: com.downforce.fantasy, live since the first release
  // build (v0.2.0-43) — changing it now would break updates for
  // installed users, so it stays.
  server: { androidScheme: 'https' },
}

export default config
