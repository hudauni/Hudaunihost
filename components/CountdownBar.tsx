"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { once } from '@/lib/once';
import { getLoc } from '@/lib/loc';
import { CdItem, CdData, normalizeCd, cdTarget } from '@/lib/countdown';

const bn = (n: number) => String(n).padStart(2, '0').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);

/** চলমান (সক্রিয় + মেয়াদ শেষ হয়নি) কাউন্টডাউনের তালিকা; এক সেকেন্ড পরপর হালনাগাদ */
export function useCountdowns() {
  const [data, setData] = useState<CdData | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    try { const c = localStorage.getItem('huda_countdown'); if (c) setData(normalizeCd(JSON.parse(c))); } catch {}
    once('settings/countdown', () => getDoc(doc(db, 'settings', 'countdown'))).then((s) => {
      const d = s.exists() ? s.data() : null;
      setData(normalizeCd(d));
      try { localStorage.setItem('huda_countdown', JSON.stringify(d)); } catch {}
    }).catch(() => {});
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const loc = getLoc();
  const running = (data?.items || [])
    .filter((i) => i.active)
    .map((i) => ({ it: i, target: cdTarget(i, loc.lat, loc.lng) }))
    .filter((x) => now && x.target > now);
  return { running, now, slideSec: data?.slideSec || 6, ready: !!data };
}

export function Rings({ it, target, now, size = 44 }: { it: CdItem; target: number; now: number; size?: number }) {
  const left = Math.floor((target - now) / 1000);
  const days = Math.floor(left / 86400), h = Math.floor(left / 3600) % 24, m = Math.floor(left / 60) % 60, s = left % 60;
  const totalDays = Math.max(1, Math.ceil((target - it.start) / 86400000));
  const rings: [number, string, number][] = [
    [days, 'দিন', days / totalDays], [h, 'ঘন্টা', h / 24], [m, 'মিনিট', m / 60], [s, 'সেকেন্ড', s / 60],
  ];
  return (
    <div className="flex gap-0.5 shrink-0">
      {rings.map(([v, label, f]) => (
        <div key={label} data-live="cdr" data-k={label} className="rounded-full p-[2px]" style={{ width: size, height: size, background: `conic-gradient(#f5c542 ${f * 360}deg, rgba(255,255,255,0.12) 0)` }}>
          <div className="w-full h-full rounded-full bg-[#06343a] flex flex-col items-center justify-center leading-none">
            <span data-live="cdn" className="text-[14px] font-bold" style={{ color: label === 'সেকেন্ড' ? '#22d3ee' : '#fde68a' }}>{bn(v)}</span>
            <span className="text-[10px] font-bold mt-0.5 text-amber-200">{label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// হোমের কাউন্টডাউন বার: একাধিক হলে পাতা-উল্টানোর মতো স্লাইড; চাপলে সব কাউন্টডাউনের পেজ
export default function CountdownBar() {
  const { running, now, slideSec } = useCountdowns();
  const [idx, setIdx] = useState(0);
  const n = running.length;
  useEffect(() => {
    if (n < 2) { setIdx(0); return; }
    const t = setInterval(() => setIdx((i) => (i + 1) % n), slideSec * 1000);
    return () => clearInterval(t);
  }, [n, slideSec]);
  if (!n) return null;
  const { it, target } = running[idx % n];
  return (
    <Link href="/countdowns/" data-live="cd" data-target={target} data-start={it.start} className="emb block w-full max-w-[292px] mx-auto mt-3 rounded-2xl px-1.5 py-0.5 font-bengali active:scale-95">
      <div key={it.id} className={`flex items-center gap-1 ${n > 1 ? 'cd-flip' : ''}`}>
        <div className="flex-1 min-w-0 text-center leading-tight">
          <p className="text-[15px] font-bold text-amber-200 break-words">{it.title}</p>
          <p className="text-[11px] text-white/70">আসতে বাকি{n > 1 ? ` · ${bn(idx % n + 1)}/${bn(n)}` : ''}</p>
        </div>
        <Rings it={it} target={target} now={now} />
      </div>
    </Link>
  );
}
