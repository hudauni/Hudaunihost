import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kaium.hudauni',
  appName: 'Huda Uni',
  webDir: 'android-fallback',
  // লোডের সময় সাদা ঝলক না দেখিয়ে অ্যাপের গাঢ় রং দেখাবে
  backgroundColor: '#001a1a',
  server: {
    // অ্যাপ এখন সরাসরি ওয়েবসাইট থেকে চলে: সাইট আপডেট করলেই অ্যাপে আপডেট চলে আসে
    url: 'https://hudauni.hudauni.workers.dev',
    androidScheme: 'https',
    // ইন্টারনেট না থাকলে এই পেজ দেখাবে (android-fallback/index.html)
    errorPath: 'offline-v3.html',
    allowNavigation: ['hudauni.hudauni.workers.dev', 'hudauni.vercel.app']
  },
  plugins: {
    GoogleAuth: {
      scopes: ['profile', 'email'],
      androidClientId: '650683096129-o8mq8rssv9od12trcsvu6dgq4gcf9co9.apps.googleusercontent.com',
      serverClientId: '650683096129-o8mq8rssv9od12trcsvu6dgq4gcf9co9.apps.googleusercontent.com',
      forceCodeForRefreshToken: true,
    },
    SplashScreen: {
      launchShowDuration: 3000,
      launchAutoHide: true,
      backgroundColor: "#001a1a",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      androidSpinnerStyle: "large",
      spinnerColor: "#10b981",
    },
  },
};

export default config;
