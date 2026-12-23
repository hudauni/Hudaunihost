"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

export default function CapacitorAppListener() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (window.top !== window) return; // অফলাইন-ভল্টের লুকানো ফ্রেমে ব্যাক-বোতাম ধরা হবে না
    if (Capacitor.isNativePlatform()) {
      const handleBackButton = () => {
        // জয়েন ডায়ালগ খোলা থাকলে: অ্যাপ বন্ধ না করে শুধু ডায়ালগ বন্ধ হবে
        if ((window as any).__hudaJoinOpen) {
          window.dispatchEvent(new Event('huda:join-back'));
          return;
        }

        // Paths where pressing back should exit the app instead of navigating back
        const exitPaths = ['/', '/login'];

        if (exitPaths.includes(pathname)) {
          CapacitorApp.exitApp();
        } else {
          router.back();
        }
      };

      const backButtonListener = CapacitorApp.addListener('backButton', handleBackButton);

      // সাইটের লিংকে চাপলে (App Links) অ্যাপের ভেতরে সেই পাতা খুলবে
      const urlListener = CapacitorApp.addListener('appUrlOpen', (e: any) => {
        try {
          const u = new URL(e.url);
          const okHosts = [window.location.host, 'hudauni.vercel.app', 'hudauni.hudauni.workers.dev'];
          if (okHosts.includes(u.host)) router.push(u.pathname + u.search + u.hash);
        } catch {}
      });

      return () => {
        backButtonListener.then(listener => listener.remove());
        urlListener.then(listener => listener.remove());
      };
    }
  }, [router, pathname]);

  return null;
}
