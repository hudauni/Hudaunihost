"use client";

import React, { useState, useEffect, useId } from 'react';
import Link from 'next/link';
import { computeDay, forbiddenRanges, NAMES, bn, fmt, DEFAULT_ADJUST, devTz, type DayTimes } from '@/lib/prayer';
import { getLoc, detectLoc } from '@/lib/loc';

// অফলাইনে নিজস্ব গণনায় চলে (API লাগে না) — লোকেশন সেভ থাকলে সেটা, নইলে ঢাকা
export default function PrayerTimeCircle({ size = 200 }: { size?: number }) {
  const cid = useId().replace(/:/g, '');
  const [loc, setLocState] = useState(() => ({ lat: 23.7104, lng: 90.4074, name: 'ঢাকা' }));
  const [tick, setTick] = useState<Date | null>(null);

  useEffect(() => {
    setLocState(getLoc());
    setTick(new Date());
    detectLoc().then((l) => { if (l) setLocState(l); });
    const t = setInterval(() => setTick(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  let view: { prayerKey: string; forb: boolean; left: number; pct: number; from: number; to: number } | null = null;
  if (tick) {
    const day = (off: number): DayTimes => { const d = new Date(tick); d.setDate(d.getDate() + off); return computeDay(d, loc.lat, loc.lng, devTz(d), DEFAULT_ADJUST); };
    const y = day(-1), t = day(0), n = day(1);
    const seq = (x: DayTimes, base: number) => ([
      ['fajr', x.fajr], ['sunrise', x.sunrise], ['ishraq', x.ishraq], ['chasht', x.chasht], ['dhuhr', x.dhuhr], ['asr', x.asr], ['maghrib', x.maghrib], ['isha', x.isha],
    ] as [string, number][]).map(([k, m]) => ({ k, s: (m + base) * 60 }));
    const all = [...seq(y, -1440), ...seq(t, 0), ...seq(n, 1440)];
    const now = tick.getHours() * 3600 + tick.getMinutes() * 60 + tick.getSeconds();
    let ci = 0;
    for (let i = 0; i < all.length; i++) if (now >= all[i].s) ci = i;
    const cur = all[ci], nx = all[ci + 1];
    const fr = forbiddenRanges(t).find((r) => now >= r.start * 60 && now < r.end * 60);
    // শুরু ও শেষ (মিনিটে): নিষিদ্ধ সময় হলে সেই নিষিদ্ধ সময়ের সীমা, নইলে চলমান ওয়াক্তের সীমা
    const from = fr ? fr.start : cur.s / 60;
    const to = fr ? fr.end : nx.s / 60;
    view = {
      prayerKey: fr ? 'forbidden' : (cur.k === 'isha' && ci < 8 ? 'tahajjud' : cur.k),
      forb: !!fr,
      left: Math.max(0, to * 60 - now),
      pct: Math.max(0, Math.min(100, ((now - from * 60) / ((to - from) * 60)) * 100)),
      from, to,
    };
  }
  const label = (k: string) => (k === 'forbidden' ? 'নিষিদ্ধ সময়' : k === 'tahajjud' ? 'তাহাজ্জুদ' : NAMES[k] || k);
  // অর্ধবৃত্ত: ভিউবক্স ২০০×১২৪, কেন্দ্র (১০০,১০৬), ব্যাসার্ধ ৮৬; নিচে ভূমির রেখা
  const R = 86, CX = 100, CY = 106;
  const arc = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;
  const pct = view?.pct || 0;
  const ang = Math.PI * (1 - pct / 100);
  const sx = CX + R * Math.cos(ang), sy = CY - R * Math.sin(ang);
  const diff = view?.left ?? 0;
  const hh = Math.floor(diff / 3600), mm = Math.floor((diff % 3600) / 60), ss = Math.floor(diff % 60);
  const p2 = (n: number) => bn(String(n).padStart(2, '0'));
  const h = size * 0.62;
  const tm = (m: number) => fmt(m);
  const col = view?.forb ? '#ef4444' : '#22d3ee';

  return (
    <Link href="/prayer/" data-live="circle" className="flex flex-col items-center justify-center font-bengali select-none">
      <div className="relative" style={{ width: size, height: h }}>
        <svg className="absolute inset-0" width={size} height={h} viewBox="0 0 200 124">
          <defs>
            <linearGradient id={`g-${cid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={view?.forb ? '#ef4444' : '#0ea5e9'} />
              <stop offset="100%" stopColor={view?.forb ? '#f87171' : '#22d3ee'} />
            </linearGradient>
            <linearGradient id={`gr-${cid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#14532d" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#052e16" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <path d={arc} stroke="rgba(0,0,0,0.25)" strokeWidth="14" fill="none" strokeLinecap="round" />
          {view && <path data-live="arc" d={arc} pathLength={100} stroke={`url(#g-${cid})`} strokeWidth="11" fill="none" strokeLinecap="round" strokeDasharray={`${pct} 100`} className="transition-all duration-1000 ease-linear" />}
          <path d={arc} stroke="rgba(255,255,255,0.12)" strokeWidth="3" fill="none" />
          {view && <circle data-live="dot" cx={sx} cy={sy} r="5.5" fill="#fde68a" stroke="#f59e0b" strokeWidth="2" />}
          {/* ভূমি */}
          <rect x="4" y="106" width="192" height="14" rx="7" fill={`url(#gr-${cid})`} stroke="rgba(255,255,255,0.12)" />
          <rect x="14" y="109" width="172" height="1.5" rx="0.75" fill="rgba(255,255,255,0.18)" />
        </svg>
        <div className="absolute left-0 right-0 flex flex-col items-center justify-end text-center pointer-events-none" style={{ bottom: h * 0.17, top: h * 0.2 }}>
          <p data-live="nm" className={`font-black leading-tight drop-shadow-md ${view?.forb ? 'text-red-400' : 'text-white'}`} style={{ fontSize: size * 0.086 }}>{view ? label(view.prayerKey) : '---'}</p>
          <p data-live="sm" className="text-white/45 font-semibold leading-tight" style={{ fontSize: size * 0.062 }}>{view?.forb ? 'নামাজ পড়া নিষেধ' : 'শেষ হতে বাকি'}</p>
          <div className="text-white font-bold leading-none flex items-center justify-center my-[2px]" style={{ fontSize: size * 0.086 }}>
            {view ? (<>
              <span data-live="hh" className="w-[1.1em] text-center">{p2(hh)}</span><span className="mx-0.5 opacity-70 font-black">:</span>
              <span data-live="mm" className="w-[1.1em] text-center">{p2(mm)}</span><span className="mx-0.5 opacity-70 font-black">:</span>
              <span data-live="ss" className="w-[1.1em] text-center" style={{ color: col }}>{p2(ss)}</span>
            </>) : <span className="opacity-10 text-[0.8em]">০০:০০:০০</span>}
          </div>
          <p data-live="rg" className="text-amber-200/90 font-bold leading-tight whitespace-nowrap" style={{ fontSize: size * 0.062 }}>{view ? `${tm(view.from)} – ${tm(view.to)}` : ''}</p>
        </div>
      </div>
    </Link>
  );
}
