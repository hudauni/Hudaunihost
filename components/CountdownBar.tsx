"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { once } from '@/lib/once';
import { getLoc } from '@/lib/loc';
import { maghribStart } from '@/lib/countdown';

type Data = { title: string; start: number; target: number; active: boolean; date?: string };
const bn = (n: number) => String(n).padStart(2, '0').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);

// অ্যাডমিন-নিয়ন্ত্রিত কাউন্টডাউন (settings/countdown)
export default function CountdownBar() {
  const [data, setData] = useState<Data | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    try { const c = localStorage.getItem('huda_countdown'); if (c) setData(JSON.parse(c)); } catch {}
    once('settings/countdown', () => getDoc(doc(db, 'settings', 'countdown'))).then((s) => {
      const d = s.exists() ? (s.data() as Data) : null;
      setData(d);
      try { localStorage.setItem('huda_countdown', JSON.stringify(d)); } catch {}
    }).catch(() => {});
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!data || !data.active || !now) return null;
  // ক্যালেন্ডার থেকে বাছা তারিখ হলে ইউজারের এলাকার মাগরিব ধরে
  const loc = getLoc();
  const target = data.date ? maghribStart(data.date, loc.lat, loc.lng) : data.target;
  if (target <= now) return null;
  const left = Math.floor((target - now) / 1000);
  const days = Math.floor(left / 86400), h = Math.floor(left / 3600) % 24, m = Math.floor(left / 60) % 60, s = left % 60;
  const totalDays = Math.max(1, Math.ceil((target - data.start) / 86400000));
  const rings: [number, string, number][] = [
    [days, 'দিন', days / totalDays], [h, 'ঘন্টা', h / 24], [m, 'মিনিট', m / 60], [s, 'সেকেন্ড', s / 60],
  ];

  return (
    <div className="w-full mt-2 flex items-center gap-2 bg-black/30 border border-amber-400/30 rounded-2xl px-2 py-1.5 font-bengali">
      <div className="flex-1 min-w-0 text-center leading-tight">
        <p className="text-[15px] font-bold text-[#18bcec] break-words">{data.title}</p>
        <p className="text-[11px] text-white/70">আসতে বাকি</p>
      </div>
      <div className="flex gap-1 shrink-0">
        {rings.map(([v, label, f]) => (
          <div key={label} className="w-[50px] h-[50px] rounded-full p-[3px]" style={{ background: `conic-gradient(${label === 'সেকেন্ড' ? '#f5c542' : '#18bcec'} ${f * 360}deg, rgba(255,255,255,0.12) 0)` }}>
            <div className="w-full h-full rounded-full bg-[#06343a] flex flex-col items-center justify-center leading-none">
              <span className={`text-[14px] font-bold ${label === 'সেকেন্ড' ? 'text-[#18bcec]' : 'text-white'}`}>{bn(v)}</span>
              <span className={`text-[10px] font-bold mt-0.5 ${label === 'সেকেন্ড' ? 'text-[#18bcec]' : 'text-amber-200'}`}>{label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
