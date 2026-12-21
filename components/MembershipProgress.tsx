"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { PlayCircle } from 'lucide-react';
import { bn } from '@/lib/prayer';
import { once } from '@/lib/once';

// হোমে "আমার শেখার অগ্রগতি": মেম্বারশিপ (অ্যাসোসিয়েট) টাস্ক ও ভিডিও
export default function MembershipProgress({ showNext = true }: { showNext?: boolean } = {}) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [prog, setProg] = useState<any>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) return;
    try {
      const c = localStorage.getItem('huda_mprog_' + user.uid);
      if (c) { const j = JSON.parse(c); setTasks(j.tasks); setProg(j.prog); setReady(true); }
    } catch {}
    (async () => {
      try {
        const snap = await once('mtasks', () => getDocs(query(collection(db, 'membershipTasks'), where('levelId', '==', 'associate'))));
        const t = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
        const p = await once('uprog/' + user.uid, () => getDoc(doc(db, 'userProgress', user.uid)));
        const pd = p.exists() ? p.data() : {};
        setTasks(t); setProg(pd); setReady(true);
        try { localStorage.setItem('huda_mprog_' + user.uid, JSON.stringify({ tasks: t, prog: pd })); } catch {}
      } catch {}
    })();
  }, [user]);

  if (!ready || !tasks.length) return null;
  const done = (id: string) => prog?.associate?.[id]?.completed === true;
  const total = tasks.length;
  const doneN = tasks.filter((t) => done(t.id)).length;
  const pct = Math.round((doneN / total) * 100);
  const unlocked = (i: number) => i === 0 || tasks[i].order >= 8 || done(tasks[i - 1].id);
  const next = tasks.map((t, i) => ({ t, i })).filter(({ t, i }) => !done(t.id) && unlocked(i)).slice(0, 3);
  const watching = (id: string) => {
    const v = prog?.videos?.[id] || {};
    return Object.values(v).some((x: any) => x && x.watchedSeconds > 0 && !x.completed);
  };

  return (
    <div className="w-full bg-white/5 backdrop-blur-xl border border-amber-200/20 rounded-2xl p-3 mt-3">
      <div className="flex items-center justify-between mb-1.5">
        <h3 className="font-black text-[15px] font-bengali bg-gradient-to-r from-amber-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">আমার শেখার অগ্রগতি</h3>
        <span className="text-emerald-300 text-[12px] font-bold font-bengali">{bn(doneN)}/{bn(total)} টাস্ক • {bn(pct)}%</span>
      </div>
      <div className="h-2.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
        <div className="h-full bg-gradient-to-r from-emerald-600 to-emerald-300 transition-all" style={{ width: `${pct}%` }} />
      </div>
      {showNext && <div className="mt-2.5 space-y-1.5">
        {next.length === 0 && <p className="text-white/70 text-[12px] text-center font-bengali">মাশাআল্লাহ! সব টাস্ক সম্পন্ন।</p>}
        {next.map(({ t }) => (
          <Link key={t.id} href={`/membership/associate/task/?id=${t.id}`} className="flex items-center gap-2 bg-black/30 rounded-xl px-3 py-2 active:scale-95 transition-all">
            <PlayCircle size={18} className="text-emerald-400 shrink-0" />
            <span className="flex-1 text-white text-[12px] font-bold font-bengali truncate">{t.title}</span>
            <span className="text-[10px] text-amber-300 font-bengali">{watching(t.id) ? 'চালিয়ে যান' : 'শুরু করুন'}</span>
          </Link>
        ))}
      </div>}
      {showNext && <Link href="/membership/associate/" className="block text-center text-[11px] text-cyan-300 font-bold font-bengali mt-2">সব মেম্বারশিপ ভিডিও ও টাস্ক দেখুন →</Link>}
    </div>
  );
}
