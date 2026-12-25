"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { once } from '@/lib/once';
import { calendarLines } from '@/lib/dates';
import { computeDay, fmt, ampmBn, DEFAULT_ADJUST, devTz } from '@/lib/prayer';
import { getLoc } from '@/lib/loc';
import { islamicDay } from '@/lib/countdown';

export default function CalendarBar({ detail = false }: { detail?: boolean }) {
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
    const t = computeDay(iday, l.lat, l.lng, devTz(iday), DEFAULT_ADJUST);
    ramadan = { sehri: t.sehri, iftar: t.maghrib };
  }
  // তিন কলাম: বামে ইংরেজি, মাঝে আরবি তারিখ (সবচেয়ে বড়), ডানে বাংলা
  const [enWeek, enDate] = c.enDay.split(', ');
  const [enMonth, enYear] = c.enMonthYear.split(' ');
  const [bnWeek, bnDate] = c.bnDay.split(', ');
  const [bnMonth, bnYear] = c.bnMonthYear.split(' ');
  const hj = c.hijriBn.split(' ');
  const hjYear = hj.splice(-2).join(' ');

  // বিস্তারিত পেজে একই বার, তবে লিংক ছাড়া এবং আরবি হরফের তারিখসহ
  const Box: React.ElementType = detail ? 'div' : Link;

  return (
    <Box {...(detail ? {} : { href: '/prayer/' })} className="block w-full max-w-[292px] mx-auto bg-white/5 backdrop-blur-xl border border-amber-200/20 rounded-2xl px-1 py-0.5 active:scale-95 transition-all">
      <div className="flex items-center gap-1">
        <div className="flex-1 min-w-0 text-center leading-snug" dir="ltr">
          <p data-live="ew" className="text-[11px] text-white/70">{enWeek}</p>
          <p data-live="ed" className="text-[12px] font-bold text-white whitespace-nowrap">{enDate} {enMonth}</p>
          <p data-live="ey" className="text-[11px] text-white/60">{enYear}</p>
        </div>
        <div className="shrink-0 min-w-[104px] text-center rounded-2xl bg-black/45 border border-amber-400/50 px-2 py-0.5 font-bengali leading-tight">
          <p data-live="hj" className="text-[19px] font-black text-amber-300 whitespace-nowrap">{hj.join(' ')}</p>
          <p data-live="hy" className="text-[11px] font-bold text-amber-100/80">{hjYear}</p>
          {detail
            ? <p dir="rtl" className="text-[13px] font-bold text-amber-100 mt-0.5" style={{ fontFamily: 'serif' }}>{c.arHijri}</p>
            : <p className="text-[9px] text-emerald-300 mt-0.5">বিস্তারিত →</p>}
        </div>
        <div className="flex-1 min-w-0 text-center leading-snug font-bengali">
          <p data-live="bw" className="text-[11px] text-white/70">{bnWeek}</p>
          <p data-live="bd" className="text-[12px] font-bold text-white whitespace-nowrap">{bnDate} {bnMonth}</p>
          <p data-live="by" className="text-[11px] text-white/60">{bnYear}</p>
        </div>
      </div>
      {ramadan && (
        <p className="text-[12px] text-amber-300 font-bold font-bengali text-center mt-1">🌙 সেহরি শেষ {ampmBn(ramadan.sehri)} {fmt(ramadan.sehri)} • ইফতার {ampmBn(ramadan.iftar)} {fmt(ramadan.iftar)}</p>
      )}
    </Box>
  );
}
