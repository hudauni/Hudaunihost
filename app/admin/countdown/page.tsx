"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Timer, Save, Loader2 } from 'lucide-react';
import { maghribStart } from '@/lib/countdown';
import { calendarLines } from '@/lib/dates';

const box = 'w-full bg-black/40 border border-white/10 rounded-lg p-2';

export default function AdminCountdown() {
  const [title, setTitle] = useState('');
  const [active, setActive] = useState(true);
  const [mode, setMode] = useState<'date' | 'manual'>('date');
  const [date, setDate] = useState('');
  const [dur, setDur] = useState(['', '', '', '']);
  const [saved, setSaved] = useState<{ start: number; target: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [offset, setOffset] = useState(-1);

  useEffect(() => {
    getDoc(doc(db, 'settings', 'ticker')).then((s) => {
      const v = s.data()?.hijriOffset;
      if (typeof v === 'number') setOffset(v);
    }).catch(() => {});
    getDoc(doc(db, 'settings', 'countdown')).then((s) => {
      if (!s.exists()) return;
      const d: any = s.data();
      setTitle(d.title || ''); setActive(d.active !== false);
      if (d.target) setSaved({ start: d.start, target: d.target });
      if (d.date) setDate(d.date); else if (d.target) setMode('manual');
    }).catch(() => setMsg('আগের তথ্য আনা যায়নি — পেজটি আবার লোড করুন')).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setMsg('');
    const now = Date.now();
    let next = saved;
    let keepDate = mode === 'date' ? date : '';
    if (mode === 'date') {
      if (date) next = { start: saved && saved.target === maghribStart(date) ? saved.start : now, target: maghribStart(date) };
      else next = null;
    } else {
      const [d, h, m, s] = dur.map((v) => Math.max(0, parseInt(v || '0', 10)));
      const ms = (d * 86400 + h * 3600 + m * 60 + s) * 1000;
      if (ms > 0) next = { start: now, target: now + ms };
      else keepDate = date; // সময় না বসালে আগেরটাই থাকবে
    }
    if (!title.trim() || !next) { setMsg('টাইটেল এবং তারিখ বা সময় দিন'); return; }
    if (active && next.target <= now) { setMsg('ভবিষ্যতের তারিখ দিন'); return; }
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'countdown'), { title: title.trim(), active, ...next, ...(keepDate ? { date: keepDate } : {}) });
      setSaved(next); setDate(keepDate); setDur(['', '', '', '']);
      setMsg('সেভ হয়েছে ✓');
    } catch { setMsg('সেভ হয়নি — ইন্টারনেট/অনুমতি দেখুন'); }
    setSaving(false);
  };

  if (loading) return <div className="p-10 text-white"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="p-6 max-w-xl text-white font-bengali space-y-4">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Timer /> কাউন্টডাউন</h1>
      <label className="block text-sm">টাইটেল
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="যেমন: পবিত্র রমজান" className={box} />
      </label>
      <div className="flex gap-2">
        {([['date', 'ক্যালেন্ডার থেকে'], ['manual', 'ম্যানুয়ালি']] as const).map(([k, t]) => (
          <button key={k} onClick={() => setMode(k)} className={`px-4 py-2 rounded-lg text-sm ${mode === k ? 'bg-emerald-600' : 'bg-white/10'}`}>{t}</button>
        ))}
      </div>
      {mode === 'date' ? (
        <div className="space-y-1">
          <label className="block text-sm">তারিখ (ইংরেজি)
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={box} style={{ colorScheme: 'dark' }} />
          </label>
          {date && (
            <p className="text-sm text-cyan-200">
              {calendarLines(new Date(`${date}T12:00:00`), offset).hijriBn} — শুরু: {new Date(maghribStart(date)).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', dateStyle: 'long', timeStyle: 'short' })} (ঢাকার মাগরিব)
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {['দিন', 'ঘন্টা', 'মিনিট', 'সেকেন্ড'].map((t, i) => (
            <label key={t} className="text-sm">{t}
              <input type="number" min={0} value={dur[i]} onChange={(e) => setDur(dur.map((v, j) => (j === i ? e.target.value : v)))} className={box} />
            </label>
          ))}
        </div>
      )}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> হোম পেজে দেখাও</label>
      <button onClick={save} disabled={saving} className="px-6 py-3 bg-emerald-600 rounded-xl font-bold flex items-center gap-2">{saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} সেভ করুন</button>
      {msg && <p className="text-amber-200 text-sm">{msg}</p>}
    </div>
  );
}
