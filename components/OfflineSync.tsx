"use client";
import { useEffect } from 'react';
import { isNativeApp } from '@/lib/homeSnap';

// অফলাইনে লেখা রিপোর্ট অ্যাপের অফলাইন পেজে জমা থাকে (https://localhost)।
// নেট এলে সেখানকার লুকানো একটি পেজ খুলে জমাগুলো পাঠিয়ে দেওয়া হয়।
export default function OfflineSync() {
  useEffect(() => {
    if (!isNativeApp() || window.top !== window) return;
    let busy = false;
    const run = () => {
      if (busy || !navigator.onLine) return;
      busy = true;
      const f = document.createElement('iframe');
      f.setAttribute('data-nosnap', '1');
      f.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;border:0;visibility:hidden';
      f.src = 'https://localhost/flush.html';
      document.body.appendChild(f);
      setTimeout(() => { f.remove(); busy = false; }, 20000);
    };
    const t = setTimeout(run, 8000);
    window.addEventListener('online', run);
    return () => { clearTimeout(t); window.removeEventListener('online', run); };
  }, []);
  return null;
}
