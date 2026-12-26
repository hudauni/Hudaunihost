"use client";
import React, { useEffect, useMemo, useState } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { Trophy, Loader2, Search } from 'lucide-react';
import { bn } from '@/lib/prayer';

// টপ ইউজার: মেম্বারশিপ ম্যানেজমেন্টের ভিডিও ক্লাস যে যত বেশি সম্পন্ন করেছে (নতুন হায়ারার্কির সম্পন্ন আইটেমও পাশে দেখানো হয়)
type Row = { uid: string; name: string; id: string; role: string; vids: number; tasks: number; learn: number; last: number };

export default function TopUsers() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [lim, setLim] = useState(50);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [us, ps] = await Promise.all([getDocs(collection(db, 'users')), getDocs(collection(db, 'userProgress'))]);
        const info: Record<string, any> = {};
        us.docs.forEach((d) => { const x: any = d.data(); info[x.uid || d.id] = x; info[d.id] = x; });
        const out: Row[] = ps.docs.map((p) => {
          const d: any = p.data();
          let vids = 0;
          Object.values(d.videos || {}).forEach((t: any) => Object.values(t || {}).forEach((v: any) => { if (v && v.completed) vids++; }));
          let tasks = 0;
          Object.values(d.associate || {}).forEach((t: any) => { if (t && t.completed) tasks++; });
          let learn = 0, last = 0;
          Object.values(d.learn || {}).forEach((n: any) => { if (n && n.d) { learn++; last = Math.max(last, n.t || 0); } });
          const u = info[p.id] || {};
          return { uid: p.id, name: u.displayName || u.name || u.email || p.id, id: String(u.associateId ?? ''), role: u.role || '', vids, tasks, learn, last };
        }).filter((r) => r.vids > 0 || r.learn > 0);
        out.sort((a, b) => b.vids - a.vids || b.tasks - a.tasks || b.learn - a.learn);
        setRows(out);
      } catch (e: any) { setErr('তালিকা আনা যায়নি: ' + (e?.message || '')); }
      setLoading(false);
    })();
  }, []);

  const list = useMemo(() => rows.filter((r) => !q || (r.name + r.id).toLowerCase().includes(q.toLowerCase())).slice(0, lim), [rows, q, lim]);

  return (
    <div className="p-4 md:p-8 text-white max-w-3xl">
      <h1 className="text-2xl font-black flex items-center gap-2 mb-1"><Trophy className="text-amber-300" /> টপ ইউজার</h1>
      <p className="text-white/60 text-sm mb-4">মেম্বারশিপ ম্যানেজমেন্টের ভিডিও ক্লাস সবচেয়ে বেশি সম্পন্ন করেছে এমন ইউজারদের তালিকা।</p>
      <div className="flex gap-2 mb-4 items-center">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-3 text-white/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="নাম বা আইডি খুঁজুন" className="w-full bg-black/40 border border-white/10 rounded-lg p-2 pl-9" /></div>
        <select value={lim} onChange={(e) => setLim(Number(e.target.value))} className="bg-black/40 border border-white/10 rounded-lg p-2">
          {[10, 20, 50, 100, 500].map((n) => <option key={n} value={n}>প্রথম {bn(n)} জন</option>)}
        </select>
      </div>
      {loading ? <div className="py-10 flex justify-center"><Loader2 className="animate-spin" /></div> : err ? <p className="text-red-300">{err}</p> : !list.length ? <p className="text-white/60">কেউ নেই।</p> : (
        <div className="space-y-2">
          {list.map((r, i) => (
            <div key={r.uid} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black ${i === 0 ? 'bg-amber-400 text-black' : i === 1 ? 'bg-slate-300 text-black' : i === 2 ? 'bg-orange-400 text-black' : 'bg-white/10'}`}>{bn(i + 1)}</div>
              <div className="flex-1 min-w-0">
                <p className="font-bold truncate">{r.name}</p>
                <p className="text-[11px] text-white/50">আইডি: {r.id || '—'} · {r.role || '—'}</p>
              </div>
              <div className="text-right text-[12px]">
                <p className="text-emerald-300 font-black text-base">{bn(r.vids)} ভিডিও</p>
                <p className="text-white/50">{bn(r.tasks)} টাস্ক · নতুন {bn(r.learn)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
