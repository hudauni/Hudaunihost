"use client";

import React, { useState, useEffect, useId } from 'react';
import Link from 'next/link';
import { computeDay, forbiddenRanges, NAMES, bn, DEFAULT_ADJUST, type DayTimes } from '@/lib/prayer';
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

  let view: { prayerKey: string; forb: boolean; left: number; pct: number } | null = null;
  if (tick) {
    const day = (off: number): DayTimes => { const d = new Date(tick); d.setDate(d.getDate() + off); return computeDay(d, loc.lat, loc.lng, 6, DEFAULT_ADJUST); };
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
    view = {
      prayerKey: fr ? 'forbidden' : (cur.k === 'isha' && ci < 8 ? 'tahajjud' : cur.k),
      forb: !!fr,
      left: nx.s - now,
      pct: Math.max(0, Math.min(100, ((now - cur.s) / (nx.s - cur.s)) * 100)),
    };
  }
  const label = (k: string) => (k === 'forbidden' ? 'নিষিদ্ধ সময়' : k === 'tahajjud' ? 'তাহাজ্জুদ' : NAMES[k] || k);
  const radius = size * 0.4;
  const circ = 2 * Math.PI * radius;
  const off = circ - ((view?.pct || 0) / 100) * circ;
  const diff = view?.left ?? 0;
  const hh = Math.floor(diff / 3600), mm = Math.floor((diff % 3600) / 60), ss = diff % 60;
  const p2 = (n: number) => bn(String(n).padStart(2, '0'));

  return (
    <Link href="/prayer/" className="flex flex-col items-center justify-center font-bengali select-none">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg className="absolute transform -rotate-90" width={size} height={size}>
          <defs>
            <linearGradient id={`g-${cid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={view?.forb ? '#ef4444' : '#0ea5e9'} />
              <stop offset="50%" stopColor={view?.forb ? '#f87171' : '#22d3ee'} />
              <stop offset="100%" stopColor={view?.forb ? '#ef4444' : '#0ea5e9'} />
            </linearGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(0,0,0,0.2)" strokeWidth={size * 0.12} fill="transparent" />
          {view && <circle cx={size / 2} cy={size / 2} r={radius} stroke={`url(#g-${cid})`} strokeWidth={size * 0.1} strokeDasharray={circ} strokeDashoffset={off} fill="transparent" className="transition-all duration-1000 ease-linear" />}
          <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.1)" strokeWidth={size * 0.04} fill="transparent" />
        </svg>
        <div className="z-10 text-center flex flex-col items-center justify-center w-full px-6 pointer-events-none">
          <p className={`font-black leading-tight drop-shadow-md ${view?.forb ? 'text-red-400' : 'text-white'}`} style={{ fontSize: size * 0.11 }}>{view ? label(view.prayerKey) : '---'}</p>
          <p className="text-white/40 font-semibold mb-1" style={{ fontSize: size * 0.06 }}>{view?.forb ? 'নামাজ পড়া নিষেধ' : 'শেষ হতে বাকি'}</p>
          <div className="text-white font-bold leading-none flex items-center justify-center" style={{ fontSize: size * 0.1 }}>
            {view ? (<>
              <span className="w-[1.1em] text-center">{p2(hh)}</span><span className="mx-1 opacity-70 font-black">:</span>
              <span className="w-[1.1em] text-center">{p2(mm)}</span><span className="mx-1 opacity-70 font-black">:</span>
              <span className={`${view.forb ? 'text-red-400' : 'text-cyan-400'} w-[1.1em] text-center`}>{p2(ss)}</span>
            </>) : <span className="opacity-10 text-[0.8em]">০০:০০:০০</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}
