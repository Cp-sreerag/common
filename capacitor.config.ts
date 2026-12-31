import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Independent application identifier (not tied to Arkay)
  appId: 'in.common.app',
  appName: 'COMMON',
  webDir: 'dist',
  backgroundColor: '#F4F3EF',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#F4F3EF',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#F4F3EF',
      overlaysWebView: false,
    },
  },
};

export default config;
