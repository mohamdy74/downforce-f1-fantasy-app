import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.downforce.fantasy',
  appName: 'DOWNFORCE',
  webDir: 'dist',
  // WebView background while the page loads: AMOLED black (#000000)
  // matching the splash screen, so launch never shows the default white.
  backgroundColor: '#000000',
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
