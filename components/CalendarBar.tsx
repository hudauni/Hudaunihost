"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { once } from '@/lib/once';
import { calendarLines } from '@/lib/dates';

export default function CalendarBar() {
  const [off, setOff] = useState<number>(-1);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    try { const c = localStorage.getItem('huda_hijri_off'); if (c !== null) setOff(parseInt(c, 10)); } catch {}
    once('settings/ticker', () => getDoc(doc(db, 'settings', 'ticker'))).then((s) => {
      if (s.exists() && typeof (s.data() as any).hijriOffset === 'number') {
        const v = (s.data() as any).hijriOffset; setOff(v);
        try { localStorage.setItem('huda_hijri_off', String(v)); } catch {}
      }
    }).catch(() => {});
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;
  const c = calendarLines(now, off);
  return (
    <Link href="/prayer/" className="block w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl px-3 py-2 text-center active:scale-95 transition-all">
      <p className="text-[12px] font-bold text-white font-bengali leading-snug">{c.bn}</p>
      <p className="text-[11px] text-cyan-200 font-bengali leading-snug">{c.hijriBn}</p>
      <div className="flex justify-between gap-2 text-[10px] text-white/60 mt-0.5">
        <span dir="ltr">{c.en}</span>
        <span dir="rtl" style={{ fontFamily: 'serif' }}>{c.ar}</span>
      </div>
      <p className="text-[11px] text-emerald-300 font-bold font-bengali mt-1">বিস্তারিত ক্যালেন্ডার দেখুন →</p>
    </Link>
  );
}
