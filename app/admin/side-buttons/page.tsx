"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { CircleDot, Save, Loader2 } from 'lucide-react';
import HudaSpinner from '@/components/HudaSpinner';
import { SIDE_ICONS, DEFAULT_SIDE, mergeSide, SideConfig, SideBtn } from '@/lib/sideButtons';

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

function Editor({ title, v, set }: { title: string; v: SideBtn; set: (b: SideBtn) => void }) {
  const known = PAGES.some((p) => p.href === v.href);
  return (
    <section className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
      <h2 className="font-bold">{title}</h2>

      <div>
        <label className="text-[12px] text-white/60">বোতামের নিচের নাম</label>
        <input value={v.label} maxLength={18} onChange={(e) => set({ ...v, label: e.target.value })}
          placeholder="যেমন: আল কুরআন" className="w-full mt-1 bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-400" />
        <p className="text-[11px] text-white/40 mt-1">ছোট নাম ভালো দেখায় (সর্বোচ্চ ১৮ অক্ষর)। নাম ও পেজ দুটোই ফাঁকা রাখলে এই পাশে বোতাম দেখাবে না।</p>
      </div>

      <div>
        <label className="text-[12px] text-white/60">ক্লিক করলে যে পেজ খুলবে</label>
        <select value={known ? v.href : ''} onChange={(e) => e.target.value && set({ ...v, href: e.target.value })}
          className="w-full mt-1 bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white outline-none">
          <option value="">— তালিকা থেকে বাছুন —</option>
          {PAGES.map((p) => <option key={p.href} value={p.href}>{p.name} ({p.href})</option>)}
        </select>
        <input value={v.href} onChange={(e) => set({ ...v, href: e.target.value.trim() })}
          placeholder="অথবা নিজে লিখুন: /courses অথবা https://..." dir="ltr"
          className="w-full mt-2 bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-400" />
      </div>

      <div>
        <label className="text-[12px] text-white/60">আইকন</label>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-1">
          {Object.entries(SIDE_ICONS).map(([k, { name, Icon }]) => (
            <button key={k} type="button" onClick={() => set({ ...v, icon: k })}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[10px] ${v.icon === k ? 'border-emerald-400 bg-emerald-500/10' : 'border-white/10 bg-black/30'}`}>
              <Icon size={20} className="text-amber-200" />{name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Preview({ b }: { b: SideBtn }) {
  if (!b.label.trim() && !b.href.trim()) return <div className="w-[70px] text-center text-[10px] text-white/30">(খালি)</div>;
  const Icon = (SIDE_ICONS[b.icon] || SIDE_ICONS.star).Icon;
  return (
    <div className="w-[70px] flex flex-col items-center">
      <span className="btn3d w-[52px] h-[52px] rounded-full flex items-center justify-center"><Icon size={22} className="text-amber-200" /></span>
      <span className="mt-1.5 text-[11px] leading-tight font-bold text-amber-100/90 text-center break-words">{b.label}</span>
    </div>
  );
}

export default function AdminSideButtons() {
  const [cfg, setCfg] = useState<SideConfig>(DEFAULT_SIDE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getDoc(doc(db, 'settings', 'sideButtons')).then((s) => { if (s.exists()) setCfg(mergeSide(s.data())); }).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true); setMsg('');
    try {
      const clean = (b: SideBtn) => ({ label: b.label.trim(), href: b.href.trim(), icon: b.icon });
      const data = { left: clean(cfg.left), right: clean(cfg.right) };
      await setDoc(doc(db, 'settings', 'sideButtons'), { ...data, updatedAt: serverTimestamp() });
      try { localStorage.setItem('huda_side', JSON.stringify(data)); } catch {}
      setMsg('সেভ হয়েছে ✓ (ইউজারদের হোমে পরের বার খোলার সময় থেকে দেখাবে)');
    } catch { setMsg('সেভ হয়নি — ইন্টারনেট/অনুমতি দেখুন'); }
    setSaving(false);
  };

  if (loading) return <div className="p-10 flex justify-center"><HudaSpinner /></div>;

  return (
    <div className="p-6 max-w-3xl text-white font-bengali space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2"><CircleDot /> প্রেয়ার সার্কেলের পাশের বোতাম</h1>
      <p className="text-sm text-white/60">হোম পেজে নামাজের সময়ের সার্কেলের বাম ও ডান পাশে দুটি ছোট গোল বোতাম দেখায়। এখানে প্রতিটির নাম, আইকন ও কোন পেজ খুলবে ঠিক করুন।</p>

      <section className="rounded-2xl p-5 border border-white/10 bg-[#001a1a]">
        <p className="text-[11px] text-white/40 mb-3">প্রিভিউ</p>
        <div className="flex items-center justify-between max-w-[320px] mx-auto">
          <Preview b={cfg.left} />
          <div className="w-[120px] h-[70px] rounded-t-full border-2 border-white/10 border-b-0" />
          <Preview b={cfg.right} />
        </div>
      </section>

      <Editor title="বাম পাশের বোতাম" v={cfg.left} set={(b) => setCfg({ ...cfg, left: b })} />
      <Editor title="ডান পাশের বোতাম" v={cfg.right} set={(b) => setCfg({ ...cfg, right: b })} />

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 bg-emerald-600 rounded-xl font-bold flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} সেভ করুন</button>
        {msg && <span className="text-sm text-emerald-300">{msg}</span>}
      </div>
    </div>
  );
}
