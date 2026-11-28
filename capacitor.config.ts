import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.downforce.fantasy',
  appName: 'Downforce F1 Fantasy',
  webDir: 'dist',
  // WebView background while the page loads: dark carbon, never the
  // default white (this is the white "flash" on cold launch).
  backgroundColor: '#0a0b10',
  // Package name can be changed here (and in android/app/build.gradle)
  // before the first release build if the user prefers another id.
  server: { androidScheme: 'https' },
}

export default config
