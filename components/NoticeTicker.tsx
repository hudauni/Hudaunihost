"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { once } from '@/lib/once';

export type TickerItem = { id: string; text: string; active: boolean };

// অ্যাডমিন-নিয়ন্ত্রিত নোটিশ টিকার (settings/ticker) — ডান থেকে বামে চলে (বাংলা পড়ার সুবিধার জন্য), অফলাইনে শেষ দেখা নোটিশ দেখায়
export default function NoticeTicker() {
  const [items, setItems] = useState<TickerItem[]>([]);
  const [speed, setSpeed] = useState(40);

  useEffect(() => {
    try {
      const c = localStorage.getItem('huda_ticker');
      if (c) { const j = JSON.parse(c); setItems(j.items || []); setSpeed(j.speed || 40); }
    } catch {}
    once('settings/ticker', () => getDoc(doc(db, 'settings', 'ticker'))).then((s) => {
      if (!s.exists()) { setItems([]); return; }
      const d: any = s.data();
      const it = (d.items || []) as TickerItem[];
      setItems(it); setSpeed(d.speed || 40);
      try { localStorage.setItem('huda_ticker', JSON.stringify({ items: it, speed: d.speed || 40 })); } catch {}
    }).catch(() => {});
  }, []);

  const live = items.filter((i) => i.active && i.text.trim());
  if (!live.length) return null;
  const text = live.map((i) => i.text.trim()).join('   ✦   ');
  const dur = Math.max(12, Math.round((text.length * 0.25 * 40) / speed));
  return (
    <div className="w-full max-w-[264px] mx-auto overflow-hidden rounded-full bg-black/40 border border-amber-400/30 py-0.5 my-1.5" dir="ltr">
      <style>{`@keyframes hudaTick{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
      <div className="flex whitespace-nowrap w-max" style={{ animation: `hudaTick ${dur}s linear infinite` }}>
        {[0, 1].map((k) => (
          <span key={k} className="px-6 text-[15px] leading-6 font-bold text-amber-200 font-bengali">{text}   ✦   </span>
        ))}
      </div>
    </div>
  );
}
