import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.renonmartins.financas',
  appName: 'Finanças',
  webDir: 'dist',
  backgroundColor: '#1b1a18',
  ios: { contentInset: 'never' },
};

export default config;
