import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bigbearideas.rolodexcaller',
  appName: 'talk-sync-dial',
  webDir: 'dist',
  plugins: {
    Contacts: {
      permissions: { contacts: 'read' }
    }
  }
};

export default config;
