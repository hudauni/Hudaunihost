"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Megaphone, Plus, Trash2, Save, Loader2 } from 'lucide-react';
import { calendarLines } from '@/lib/dates';

type Item = { id: string; text: string; active: boolean };

export default function AdminTicker() {
  const [items, setItems] = useState<Item[]>([]);
  const [speed, setSpeed] = useState(40);
  const [hijriOffset, setHijriOffset] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getDoc(doc(db, 'settings', 'ticker')).then((s) => {
      if (s.exists()) { const d: any = s.data(); setItems(d.items || []); setSpeed(d.speed || 40); if (typeof d.hijriOffset === 'number') setHijriOffset(d.hijriOffset); }
    }).finally(() => setLoading(false));
  }, []);

  const add = () => setItems([{ id: String(Date.now()), text: '', active: true }, ...items]);
  const upd = (id: string, p: Partial<Item>) => setItems(items.map((i) => (i.id === id ? { ...i, ...p } : i)));
  const del = (id: string) => { if (confirm('এই নোটিশ মুছে ফেলবেন?')) setItems(items.filter((i) => i.id !== id)); };
  const save = async () => {
    setSaving(true); setMsg('');
    try {
      await setDoc(doc(db, 'settings', 'ticker'), { items: items.filter((i) => i.text.trim()), speed, hijriOffset, updatedAt: serverTimestamp() }, { merge: true });
      setMsg('সেভ হয়েছে ✓ (ইউজারদের হোমে কিছুক্ষণের মধ্যে দেখাবে)');
    } catch { setMsg('সেভ হয়নি — ইন্টারনেট/অনুমতি দেখুন'); }
    setSaving(false);
  };
  if (loading) return <div className="p-10 text-white"><Loader2 className="animate-spin" /></div>;
  const preview = calendarLines(new Date(), hijriOffset);

  return (
    <div className="p-6 max-w-3xl text-white font-bengali space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Megaphone /> নোটিশ টিকার ও ক্যালেন্ডার</h1>

      <section className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">হোম পেজের চলমান নোটিশ</h2>
          <button onClick={add} className="px-3 py-1.5 bg-emerald-600 rounded-lg text-sm flex items-center gap-1"><Plus size={14} /> নতুন নোটিশ</button>
        </div>
        {items.length === 0 && <p className="text-white/50 text-sm">কোনো নোটিশ নেই — টিকার দেখাবে না।</p>}
        {items.map((i) => (
          <div key={i.id} className="flex gap-2 items-start">
            <textarea value={i.text} onChange={(e) => upd(i.id, { text: e.target.value })} rows={2} placeholder="নোটিশ লিখুন…" className="flex-1 bg-black/40 border border-white/10 rounded-lg p-2 text-sm" />
            <label className="text-xs flex flex-col items-center gap-1"><input type="checkbox" checked={i.active} onChange={(e) => upd(i.id, { active: e.target.checked })} />প্রকাশিত</label>
            <button onClick={() => del(i.id)} className="p-2 text-red-400"><Trash2 size={16} /></button>
          </div>
        ))}
        <label className="block text-sm">গতি (বেশি = দ্রুত): <input type="number" min={10} max={120} value={speed} onChange={(e) => setSpeed(parseInt(e.target.value || '40', 10))} className="w-20 bg-black/40 border border-white/10 rounded p-1 ml-2" /></label>
      </section>

      <section className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
        <h2 className="font-bold">হিজরি (আরবি) তারিখ সমন্বয়</h2>
        <p className="text-sm text-white/60">সৌদি (উম্মুল কুরা) তারিখ থেকে কত দিন যোগ/বিয়োগ হবে। বাংলাদেশে সাধারণত −১। চাঁদ দেখার ঘোষণার পর প্রয়োজনে বদলান।</p>
        <div className="flex gap-2">
          {[-2, -1, 0, 1].map((v) => <button key={v} onClick={() => setHijriOffset(v)} className={`px-4 py-1.5 rounded-lg text-sm ${hijriOffset === v ? 'bg-emerald-600' : 'bg-white/10'}`}>{v > 0 ? `+${v}` : v}</button>)}
        </div>
        <p className="text-sm text-cyan-200">আজকের প্রিভিউ: {preview.hijriBn} • {preview.bn}</p>
      </section>

      <button onClick={save} disabled={saving} className="px-6 py-3 bg-emerald-600 rounded-xl font-bold flex items-center gap-2">{saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} সেভ করুন</button>
      {msg && <p className="text-amber-200 text-sm">{msg}</p>}
    </div>
  );
}
