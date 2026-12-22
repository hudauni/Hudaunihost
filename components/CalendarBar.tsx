"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { once } from '@/lib/once';
import { calendarLines } from '@/lib/dates';
import { computeDay, fmt, ampmBn, DEFAULT_ADJUST } from '@/lib/prayer';
import { getLoc } from '@/lib/loc';
import { islamicDay } from '@/lib/countdown';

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
  // আরবি তারিখ মাগরিবে বদলায়; ইংরেজি ও বাংলা তারিখ আগের মতোই
  const l = getLoc();
  const iday = islamicDay(now, l.lat, l.lng);
  const h = calendarLines(iday, off);
  const c = { ...calendarLines(now, off), hijri: h.hijri, hijriBn: h.hijriBn, arHijri: h.arHijri };
  // রমজান মাসে (হিজরি ৯ম মাস) সেহরি শেষ ও ইফতারের সময় দেখানো
  let ramadan: { sehri: number; iftar: number } | null = null;
  if (c.hijri && c.hijri.month === 9) {
    const t = computeDay(iday, l.lat, l.lng, 6, DEFAULT_ADJUST);
    ramadan = { sehri: t.sehri, iftar: t.maghrib };
  }
  return (
    <Link href="/prayer/" className="block w-full bg-white/5 backdrop-blur-xl border border-amber-200/20 rounded-2xl px-3 py-2 text-center active:scale-95 transition-all">
      {/* উপরে মাঝখানে হাইলাইট: আরবি (হিজরি) তারিখ এক লাইনে */}
      {c.hijriBn && (
        <div className="mx-auto inline-block px-4 py-1.5 rounded-3xl bg-amber-400/15 border border-amber-300/30 leading-snug">
          <p className="text-[13px] font-black text-amber-200 font-bengali">{c.hijriBn}</p>
          <p dir="rtl" className="text-[14px] font-bold text-amber-100" style={{ fontFamily: 'serif' }}>{c.arHijri}</p>
        </div>
      )}
      {/* নিচে দুই পাশে: বামে ইংরেজি, ডানে বাংলা — প্রতিটি দুই লাইনে */}
      <div className="grid grid-cols-2 gap-2 mt-1.5">
        <div className="text-left border-r border-white/10 pr-2" dir="ltr">
          <p className="text-[12px] font-bold text-white leading-snug">{c.enDay}</p>
          <p className="text-[11px] text-white/60 leading-snug">{c.enMonthYear}</p>
        </div>
        <div className="text-right pl-2">
          <p className="text-[12px] font-bold text-white font-bengali leading-snug">{c.bnDay}</p>
          <p className="text-[11px] text-white/60 font-bengali leading-snug">{c.bnMonthYear}</p>
        </div>
      </div>
      {ramadan && (
        <p className="text-[12px] text-amber-300 font-bold font-bengali mt-1">🌙 সেহরি শেষ {ampmBn(ramadan.sehri)} {fmt(ramadan.sehri)} • ইফতার {ampmBn(ramadan.iftar)} {fmt(ramadan.iftar)}</p>
      )}
      <p className="text-[11px] text-emerald-300 font-bold font-bengali mt-1">বিস্তারিত ক্যালেন্ডার দেখুন →</p>
    </Link>
  );
}
