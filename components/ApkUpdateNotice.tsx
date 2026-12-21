"use client";
import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Download, X } from 'lucide-react';

// শুধু APK-তে: অ্যাডমিন settings/app-এ নতুন বিল্ড নম্বর দিলে ব্যবহারকারীকে নতুন সংস্করণের নোটিশ দেখায়
export default function ApkUpdateNotice() {
  const [info, setInfo] = useState<{ build: number; msg: string } | null>(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let dead = false;
    (async () => {
      try {
        const mine = parseInt((await CapacitorApp.getInfo()).build || '0', 10) || 0;
        const s = await getDoc(doc(db, 'settings', 'app'));
        if (!s.exists() || dead) return;
        const d: any = s.data();
        const latest = Number(d.latestBuild) || 0;
        if (latest > mine && localStorage.getItem('apk_dismiss') !== String(latest)) {
          setInfo({ build: latest, msg: d.message || 'অ্যাপের নতুন সংস্করণ এসেছে। আপডেট করুন।' });
        }
      } catch {}
    })();
    return () => { dead = true; };
  }, []);

  if (!info) return null;
  const open = async () => {
    try { await Browser.open({ url: window.location.origin + '/download/' }); } catch { window.location.href = '/download/'; }
  };
  const close = () => { try { localStorage.setItem('apk_dismiss', String(info.build)); } catch {} setInfo(null); };
  return (
    <div className="fixed left-3 right-3 bottom-20 z-[70] rounded-2xl border border-amber-300/40 bg-[#062a22]/95 backdrop-blur-md p-3 shadow-2xl flex items-center gap-3 font-bengali">
      <Download size={20} className="text-amber-200 shrink-0" />
      <p className="flex-1 text-[13px] text-white leading-snug">{info.msg}</p>
      <button onClick={open} className="px-3 py-1.5 rounded-full bg-emerald-500 text-white text-[12px] font-bold">ডাউনলোড</button>
      <button onClick={close} aria-label="বন্ধ" className="p-1 text-white/60"><X size={16} /></button>
    </div>
  );
}
