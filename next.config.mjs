import withPWAInit from 'next-pwa';

const withPWA = withPWAInit({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
  // ক্যাশ নিয়ম: ধীর নেটে বেশিক্ষণ সাদা পর্দায় অপেক্ষা না করে ৪ সেকেন্ড পরে জমানো কপি দেখাবে;
  // _next/static ফাইল নামে হ্যাশ থাকে, তাই বেশি দিন ও বেশি সংখ্যায় জমানো নিরাপদ
  runtimeCaching: [
    { urlPattern: /^https:\/\/fonts\.(?:gstatic|googleapis)\.com\/.*/i, handler: 'CacheFirst', options: { cacheName: 'google-fonts', expiration: { maxEntries: 40, maxAgeSeconds: 365 * 24 * 60 * 60 } } },
    { urlPattern: /\/_next\/static\/.+\.(?:js|css|woff2?)$/i, handler: 'CacheFirst', options: { cacheName: 'next-static', expiration: { maxEntries: 400, maxAgeSeconds: 30 * 24 * 60 * 60 } } },
    { urlPattern: /\.(?:jpg|jpeg|gif|png|svg|ico|webp)$/i, handler: 'StaleWhileRevalidate', options: { cacheName: 'static-image-assets', expiration: { maxEntries: 100, maxAgeSeconds: 7 * 24 * 60 * 60 } } },
    { urlPattern: /\/quran-translations\/.+\.json$/i, handler: 'CacheFirst', options: { cacheName: 'quran-data', expiration: { maxEntries: 300, maxAgeSeconds: 90 * 24 * 60 * 60 } } },
    { urlPattern: ({ url }) => self.origin === url.origin, handler: 'NetworkFirst', options: { cacheName: 'pages', networkTimeoutSeconds: 4, expiration: { maxEntries: 120, maxAgeSeconds: 7 * 24 * 60 * 60 } } },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true, // This is CRITICAL for Capacitor static hosting
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
};

export default withPWA(nextConfig);
