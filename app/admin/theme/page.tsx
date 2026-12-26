"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Palette, Save, Loader2 } from 'lucide-react';
import { FONTS, TEXT_COLORS, loadFont, applyTheme } from '@/lib/themeConfig';

export default function AdminTheme() {
  const [font, setFont] = useState('notoserif');
  const [text, setText] = useState('white');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    FONTS.forEach((f) => loadFont(f.id));
    getDoc(doc(db, 'settings', 'theme')).then((s) => {
      if (s.exists()) { const d: any = s.data(); if (d.font) setFont(d.font); if (d.text) setText(d.text); }
    }).finally(() => setLoading(false));
  }, []);

  const color = TEXT_COLORS.find((c) => c.id === text)?.value || '#ffffff';
  const fam = FONTS.find((f) => f.id === font)?.family || 'Hind Siliguri';

  const save = async () => {
    setSaving(true); setMsg('');
    try {
      await setDoc(doc(db, 'settings', 'theme'), { font, text, updatedAt: serverTimestamp() }, { merge: true });
      applyTheme({ font, text });
      try { localStorage.setItem('huda_theme', JSON.stringify({ font, text })); } catch {}
      setMsg('সেভ হয়েছে ✓ (ইউজারদের অ্যাপে পরের বার খোলার সময় থেকে দেখাবে)');
    } catch { setMsg('সেভ হয়নি — ইন্টারনেট/অনুমতি দেখুন'); }
    setSaving(false);
  };
  if (loading) return <div className="p-10 text-white"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="p-6 max-w-3xl text-white font-bengali space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Palette /> ফন্ট ও লেখার রং</h1>

      <section className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
        <h2 className="font-bold">অ্যাপের ফন্ট</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FONTS.map((f) => (
            <button key={f.id} onClick={() => setFont(f.id)} className={`text-left p-3 rounded-xl border transition-all ${font === f.id ? 'border-emerald-400 bg-emerald-500/10' : 'border-white/10 bg-black/30'}`}>
              <p className="text-[11px] text-white/50">{f.name}</p>
              <p className="text-lg" style={{ fontFamily: `"${f.family}", sans-serif` }}>আসসালামু আলাইকুম — হুদা ইউনি ১২৩</p>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
        <h2 className="font-bold">মূল লেখার রং</h2>
        <div className="flex flex-wrap gap-2">
          {TEXT_COLORS.map((c) => (
            <button key={c.id} onClick={() => setText(c.id)} className={`px-3 py-2 rounded-xl border text-sm flex items-center gap-2 ${text === c.id ? 'border-emerald-400 bg-emerald-500/10' : 'border-white/10 bg-black/30'}`}>
              <span className="w-4 h-4 rounded-full border border-white/30" style={{ background: c.value || '#ffffff' }} />{c.name}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl p-5 border border-white/10 bg-[#001a1a]">
        <p className="text-[11px] text-white/40 mb-2">প্রিভিউ</p>
        <p style={{ fontFamily: `"${fam}", sans-serif`, color }} className="text-xl font-bold">আসসালামু আলাইকুম</p>
        <p style={{ fontFamily: `"${fam}", sans-serif`, color }} className="text-sm mt-1">এটি অ্যাপের লেখা কেমন দেখাবে তার নমুনা। ১২৩৪৫ — ইলম শেখা ফরজ।</p>
      </section>

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 bg-emerald-600 rounded-xl font-bold flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} সেভ করুন</button>
        {msg && <span className="text-sm text-emerald-300">{msg}</span>}
      </div>
    </div>
  );
}
