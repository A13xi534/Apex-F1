import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.apexf1.simulator',
  appName: 'APEX F1 Simulator',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#090B10',
    allowMixedContent: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
