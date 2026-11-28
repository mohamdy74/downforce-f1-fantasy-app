import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.downforce.fantasy',
  appName: 'Downforce F1 Fantasy',
  webDir: 'dist',
  // Package name can be changed here (and in android/app/build.gradle)
  // before the first release build if the user prefers another id.
  server: { androidScheme: 'https' },
}

export default config
