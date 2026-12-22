"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { LayoutGrid, Save, Loader2, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import HudaSpinner from '@/components/HudaSpinner';
import { SIDE_ICONS, mergeQuick, MAX_QUICK, SideBtn } from '@/lib/sideButtons';

const PAGES: { name: string; href: string }[] = [
  { name: 'আল কুরআন', href: '/quran' },
  { name: 'নামাজের সময়', href: '/prayer' },
  { name: 'শির্ক ডিটেক্টর', href: '/shirq' },
  { name: 'রিপোর্টিং', href: '/shirq/report' },
  { name: 'কোর্সসমূহ', href: '/courses' },
  { name: 'আমার কোর্স', href: '/my-courses' },
  { name: 'লাইভ ক্লাস', href: '/live-class' },
  { name: 'শপ', href: '/shop' },
  { name: 'মেম্বারশিপ', href: '/membership' },
  { name: 'লক্ষ্য-উদ্দেশ্য', href: '/goals' },
  { name: 'সাফল্যের জন্য দক্ষতা', href: '/skills' },
  { name: 'ইসলাম কি? কেন?', href: '/what-is-islam' },
  { name: 'কাউন্সেলিং', href: '/counseling' },
  { name: 'সাদাকা', href: '/sadaka' },
  { name: 'এক্সপ্লোর', href: '/explore' },
  { name: 'নোটিফিকেশন', href: '/notifications' },
  { name: 'প্রোফাইল', href: '/profile' },
];

function Mini({ b }: { b: SideBtn }) {
  const Icon = (SIDE_ICONS[b.icon] || SIDE_ICONS.star).Icon;
  return (
    <div className="w-[64px] flex flex-col items-center">
      <span className="btn3d w-[46px] h-[46px] rounded-full flex items-center justify-center"><Icon size={20} className="text-amber-200" /></span>
      <span className="mt-1 text-[10px] leading-tight font-bold text-amber-100/90 text-center break-words w-full">{b.label || '—'}</span>
    </div>
  );
}

export default function AdminQuickButtons() {
  const [items, setItems] = useState<SideBtn[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getDoc(doc(db, 'settings', 'quickButtons')).then((s) => {
      if (s.exists()) {
        const arr = Array.isArray((s.data() as any).items) ? (s.data() as any).items : [];
        setItems(arr.map((x: any) => ({ label: String(x.label ?? ''), href: String(x.href ?? ''), icon: SIDE_ICONS[x.icon] ? x.icon : 'star' })));
      }
    }).finally(() => setLoading(false));
  }, []);

  const upd = (i: number, b: SideBtn) => setItems((a) => a.map((x, k) => (k === i ? b : x)));
  const del = (i: number) => setItems((a) => a.filter((_, k) => k !== i));
  const move = (i: number, d: number) => setItems((a) => {
    const j = i + d; if (j < 0 || j >= a.length) return a;
    const c = a.slice(); [c[i], c[j]] = [c[j], c[i]]; return c;
  });
  const add = () => setItems((a) => (a.length >= MAX_QUICK ? a : [...a, { label: '', href: '', icon: 'star' }]));

  const save = async () => {
    setSaving(true); setMsg('');
    try {
      const clean = items.map((b) => ({ label: b.label.trim(), href: b.href.trim(), icon: b.icon })).filter((b) => b.label || b.href);
      await setDoc(doc(db, 'settings', 'quickButtons'), { items: clean, updatedAt: serverTimestamp() });
      try { localStorage.setItem('huda_quick', JSON.stringify({ items: clean })); } catch {}
      setItems(mergeQuick({ items: clean }));
      setMsg('সেভ হয়েছে ✓ (ইউজারদের হোমে পরের বার খোলার সময় থেকে দেখাবে)');
    } catch { setMsg('সেভ হয়নি — ইন্টারনেট/অনুমতি দেখুন'); }
    setSaving(false);
  };

  if (loading) return <div className="p-10 flex justify-center"><HudaSpinner /></div>;

  return (
    <div className="p-6 max-w-3xl text-white font-bengali space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2"><LayoutGrid /> কাউন্টডাউনের নিচের বোতামসারি</h1>
      <p className="text-sm text-white/60">কাউন্টডাউন বারের নিচে প্রতি সারিতে ৪টি করে গোল বোতাম দেখায়। যত ইচ্ছা যোগ করুন (সর্বোচ্চ {MAX_QUICK}টি); ৪টা পূর্ণ হলে নতুন সারি হবে।</p>

      <section className="rounded-2xl p-5 border border-white/10 bg-[#001a1a]">
        <p className="text-[11px] text-white/40 mb-3">প্রিভিউ</p>
        {items.length === 0
          ? <p className="text-white/40 text-sm text-center">এখনো কোনো বোতাম নেই — হোমে কিছু দেখাবে না।</p>
          : <div className="grid grid-cols-4 gap-y-3 max-w-[320px] mx-auto justify-items-center">{items.map((b, i) => <Mini key={i} b={b} />)}</div>}
      </section>

      {items.map((b, i) => {
        const known = PAGES.some((p) => p.href === b.href);
        return (
          <section key={i} className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">বোতাম {i + 1}</h2>
              <div className="flex gap-1">
                <button onClick={() => move(i, -1)} disabled={i === 0} className="p-2 rounded-lg bg-black/30 disabled:opacity-30"><ArrowUp size={16} /></button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} className="p-2 rounded-lg bg-black/30 disabled:opacity-30"><ArrowDown size={16} /></button>
                <button onClick={() => del(i)} className="p-2 rounded-lg bg-red-500/20 text-red-300"><Trash2 size={16} /></button>
              </div>
            </div>
            <input value={b.label} maxLength={18} onChange={(e) => upd(i, { ...b, label: e.target.value })} placeholder="বোতামের নিচের নাম"
              className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-400" />
            <select value={known ? b.href : ''} onChange={(e) => e.target.value && upd(i, { ...b, href: e.target.value })}
              className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white outline-none">
              <option value="">— পেজ তালিকা থেকে বাছুন —</option>
              {PAGES.map((p) => <option key={p.href} value={p.href}>{p.name} ({p.href})</option>)}
            </select>
            <input value={b.href} dir="ltr" onChange={(e) => upd(i, { ...b, href: e.target.value.trim() })} placeholder="অথবা লিংক লিখুন: /courses অথবা https://..."
              className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-400" />
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {Object.entries(SIDE_ICONS).map(([k, { name, Icon }]) => (
                <button key={k} type="button" onClick={() => upd(i, { ...b, icon: k })} title={name}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[9px] ${b.icon === k ? 'border-emerald-400 bg-emerald-500/10' : 'border-white/10 bg-black/30'}`}>
                  <Icon size={18} className="text-amber-200" />{name}
                </button>
              ))}
            </div>
          </section>
        );
      })}

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={add} disabled={items.length >= MAX_QUICK} className="px-4 py-2.5 bg-white/10 border border-white/15 rounded-xl font-bold flex items-center gap-2 disabled:opacity-40"><Plus size={16} /> নতুন বোতাম যোগ</button>
        <button onClick={save} disabled={saving} className="px-5 py-2.5 bg-emerald-600 rounded-xl font-bold flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} সেভ করুন</button>
        {msg && <span className="text-sm text-emerald-300">{msg}</span>}
      </div>
    </div>
  );
}
