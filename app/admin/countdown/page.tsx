"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Timer, Save, Loader2, Plus, Trash2 } from 'lucide-react';
import { maghribStart, normalizeCd, cdTarget } from '@/lib/countdown';
import { calendarLines } from '@/lib/dates';

const box = 'w-full bg-black/40 border border-white/10 rounded-lg p-2';

type Row = { id: string; title: string; active: boolean; mode: 'date' | 'manual'; date: string; dur: string[]; start: number; target: number };
const rid = () => Math.random().toString(36).slice(2, 9);
const blank = (): Row => ({ id: rid(), title: '', active: true, mode: 'date', date: '', dur: ['', '', '', ''], start: 0, target: 0 });

export default function AdminCountdown() {
  const [rows, setRows] = useState<Row[]>([]);
  const [slideSec, setSlideSec] = useState(6);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [offset, setOffset] = useState(-1);

  useEffect(() => {
    getDoc(doc(db, 'settings', 'ticker')).then((s) => { const v = s.data()?.hijriOffset; if (typeof v === 'number') setOffset(v); }).catch(() => {});
    getDoc(doc(db, 'settings', 'countdown')).then((s) => {
      if (!s.exists()) return;
      const d = normalizeCd(s.data());
      setSlideSec(d.slideSec);
      const now = Date.now();
      // মেয়াদ শেষ হওয়াগুলো নিজে থেকেই বাদ (সেভ করলে স্থায়ীভাবে মুছবে)
      const live = d.items.filter((i) => cdTarget(i) > now);
      const removed = d.items.length - live.length;
      setRows(live.map((i) => ({ id: i.id, title: i.title, active: i.active, mode: i.date ? 'date' : 'manual', date: i.date || '', dur: ['', '', '', ''], start: i.start, target: i.target })));
      if (removed) setMsg(`${removed}টি মেয়াদ-শেষ কাউন্টডাউন বাদ দেওয়া হয়েছে — সেভ করলে স্থায়ী হবে।`);
    }).catch(() => setMsg('আগের তথ্য আনা যায়নি — পেজটি আবার লোড করুন')).finally(() => setLoading(false));
  }, []);

  const upd = (id: string, p: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const save = async () => {
    setMsg('');
    const now = Date.now();
    const items: any[] = [];
    for (const r of rows) {
      if (!r.title.trim()) { setMsg('প্রতিটির টাইটেল দিন'); return; }
      let start = r.start, target = r.target, date = '';
      if (r.mode === 'date') {
        if (!r.date) { setMsg(`"${r.title}": তারিখ দিন`); return; }
        date = r.date; const t = maghribStart(r.date);
        if (t !== r.target) start = now; target = t;
      } else {
        const [d, h, m, s] = r.dur.map((v) => Math.max(0, parseInt(v || '0', 10)));
        const ms = (d * 86400 + h * 3600 + m * 60 + s) * 1000;
        if (ms > 0) { start = now; target = now + ms; }
        else if (!target) { setMsg(`"${r.title}": সময় দিন`); return; }
      }
      if (!start) start = now;
      if (r.active && target <= now) { setMsg(`"${r.title}": ভবিষ্যতের তারিখ দিন`); return; }
      items.push({ id: r.id, title: r.title.trim(), active: r.active, start, target, ...(date ? { date } : {}) });
    }
    setSaving(true);
    try {
      const first = items.find((i) => i.active) || items[0];
      // পুরোনো অ্যাপ সংস্করণের জন্য প্রথমটি আগের ফরম্যাটেও থাকে
      await setDoc(doc(db, 'settings', 'countdown'), { items, slideSec, ...(first ? { title: first.title, active: first.active, start: first.start, target: first.target, ...(first.date ? { date: first.date } : {}) } : { title: '', active: false }) });
      setRows((rs) => rs.map((r) => { const i = items.find((x) => x.id === r.id); return i ? { ...r, start: i.start, target: i.target, dur: ['', '', '', ''] } : r; }));
      setMsg('সেভ হয়েছে ✓');
    } catch { setMsg('সেভ হয়নি — ইন্টারনেট/অনুমতি দেখুন'); }
    setSaving(false);
  };

  if (loading) return <div className="p-10 text-white"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="p-6 max-w-2xl text-white font-bengali space-y-4">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Timer /> কাউন্টডাউন</h1>
      <p className="text-white/60 text-sm">একাধিক কাউন্টডাউন যোগ করুন (ঈদুল ফিতর, ঈদুল আজহা, আইয়ামে বীজের রোজা, বিশেষ দিন/ক্যাম্পেইন…)। হোমে একটার পর একটা স্লাইড হবে; সময় শেষ হলে নিজে থেকেই সরে যাবে।</p>

      <label className="flex items-center gap-2 text-sm">স্লাইড বদলের সময়:
        <select value={slideSec} onChange={(e) => setSlideSec(Number(e.target.value))} className="bg-black/40 border border-white/10 rounded-lg p-2">
          {[3, 4, 5, 6, 8, 10, 15, 20, 30].map((n) => <option key={n} value={n}>{n} সেকেন্ড</option>)}
        </select>
      </label>

      {rows.map((r, idx) => (
        <div key={r.id} className="bg-white/5 border border-white/10 rounded-2xl p-3 space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-amber-200 font-black">#{idx + 1}</span>
            <input value={r.title} onChange={(e) => upd(r.id, { title: e.target.value })} placeholder="টাইটেল — যেমন: ঈদুল ফিতর" className={box} />
            <button onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))} className="p-2 rounded-lg bg-red-500/20 text-red-300" title="মুছুন"><Trash2 size={16} /></button>
          </div>
          <div className="flex gap-2">
            {([['date', 'ক্যালেন্ডার থেকে'], ['manual', 'ম্যানুয়ালি']] as const).map(([k, t]) => (
              <button key={k} onClick={() => upd(r.id, { mode: k })} className={`px-3 py-1.5 rounded-lg text-sm ${r.mode === k ? 'bg-emerald-600' : 'bg-white/10'}`}>{t}</button>
            ))}
          </div>
          {r.mode === 'date' ? (
            <div className="space-y-1">
              <input type="date" value={r.date} onChange={(e) => upd(r.id, { date: e.target.value })} className={box} style={{ colorScheme: 'dark' }} />
              {r.date && <p className="text-xs text-cyan-200">{calendarLines(new Date(`${r.date}T12:00:00`), offset).hijriBn} — শুরু: {new Date(maghribStart(r.date)).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', dateStyle: 'long', timeStyle: 'short' })} (ঢাকার মাগরিব)</p>}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {['দিন', 'ঘন্টা', 'মিনিট', 'সেকেন্ড'].map((t, i) => (
                <label key={t} className="text-xs">{t}
                  <input type="number" min={0} value={r.dur[i]} onChange={(e) => upd(r.id, { dur: r.dur.map((v, j) => (j === i ? e.target.value : v)) })} className={box} />
                </label>
              ))}
              {r.target > Date.now() && <p className="col-span-4 text-xs text-white/50">চলছে — বাকি সময় না বদলাতে চাইলে ঘর খালি রাখুন।</p>}
            </div>
          )}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.active} onChange={(e) => upd(r.id, { active: e.target.checked })} /> হোম পেজে দেখাও</label>
        </div>
      ))}

      <button onClick={() => setRows((r) => [...r, blank()])} className="px-4 py-2 bg-white/10 rounded-xl flex items-center gap-2"><Plus size={16} /> নতুন কাউন্টডাউন</button>
      <div><button onClick={save} disabled={saving} className="px-6 py-3 bg-emerald-600 rounded-xl font-bold flex items-center gap-2">{saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} সেভ করুন</button></div>
      {msg && <p className="text-amber-200 text-sm">{msg}</p>}
    </div>
  );
}
