"use client";
import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Timer } from 'lucide-react';
import { useCountdowns, Rings } from '@/components/CountdownBar';

// সব চলমান কাউন্টডাউন (ঈদ, আইয়ামে বীজের রোজা, বিশেষ দিন/ক্যাম্পেইন ইত্যাদি)
export default function CountdownsPage() {
  const { running, now, ready } = useCountdowns();
  const fmt = (t: number) => new Date(t).toLocaleString('bn-BD', { dateStyle: 'long', timeStyle: 'short' });
  return (
    <div className="min-h-screen bg-[#001a1a] text-white font-bengali p-4 pb-16">
      <div className="max-w-md mx-auto">
        <Link href="/" className="inline-flex items-center gap-1 text-amber-200 text-sm mb-3"><ArrowLeft size={16} /> হোম</Link>
        <h1 className="text-2xl font-black text-amber-200 flex items-center gap-2 mb-4"><Timer /> চলমান কাউন্টডাউন</h1>
        {!ready && !running.length ? <p className="text-white/50">লোড হচ্ছে…</p> : !running.length ? <p className="text-white/60">এখন কোনো কাউন্টডাউন চলছে না।</p> : (
          <div className="space-y-3">
            {running.map(({ it, target }) => (
              <div key={it.id} className="emb rounded-2xl p-3">
                <p className="text-[17px] font-black text-amber-200 text-center">{it.title}</p>
                <p className="text-[11px] text-white/60 text-center mb-2">{fmt(target)}</p>
                <div className="flex justify-center"><Rings it={it} target={target} now={now} size={58} /></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
