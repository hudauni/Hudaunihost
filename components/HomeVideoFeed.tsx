"use client";
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { CheckCircle2, Lock, Play } from 'lucide-react';
import YouTubePlayer from '@/components/YouTubePlayer';
import { once } from '@/lib/once';
import { bn } from '@/lib/prayer';
import { LearnNode, Level, loadAllNodes, loadLevels, hasAccess, pathOf } from '@/lib/learn';

// হোমে মেম্বারশিপ (অ্যাসোসিয়েট) ভিডিও ধারাবাহিকভাবে: এখানে দেখলেও টাস্ক/লেভেল সম্পন্ন হবে
type V = { key: string; taskId: string; taskTitle: string; ytId: string; title: string; vIdx: number; tIdx: number };

function MembershipFeed() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [vids, setVids] = useState<V[]>([]);
  const [prog, setProg] = useState<any>({});
  const [ready, setReady] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [startSec, setStartSec] = useState(0);
  const lastSaved = useRef(0);
  const progRef = useRef<any>({});
  progRef.current = prog;

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const tsnap = await once('mtasks', () => getDocs(query(collection(db, 'membershipTasks'), where('levelId', '==', 'associate'))));
        const t = tsnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
        const vsnap = await once('mvids-all', () => getDocs(collection(db, 'membershipVideos')));
        const all = vsnap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
        const list: V[] = [];
        t.forEach((tk: any, ti: number) => {
          all.filter((v) => v.taskId === tk.id).sort((a, b) => (a.order || 0) - (b.order || 0)).forEach((v, vi) => {
            if (v.youtubeId) list.push({ key: `${tk.id}/${v.youtubeId}`, taskId: tk.id, taskTitle: tk.title || '', ytId: v.youtubeId, title: v.title || '', vIdx: vi, tIdx: ti });
          });
        });
        const p = await getDoc(doc(db, 'userProgress', user.uid));
        setTasks(t); setVids(list); setProg(p.exists() ? p.data() : {}); setReady(true);
      } catch { setReady(true); }
    })();
  }, [user]);

  const taskDone = (id: string) => progRef.current?.associate?.[id]?.completed === true;
  const vDone = (v: V) => prog?.videos?.[v.taskId]?.[v.ytId]?.completed === true;
  const taskUnlocked = (ti: number) => ti === 0 || tasks[ti]?.order >= 8 || prog?.associate?.[tasks[ti - 1]?.id]?.completed === true;
  const vidUnlocked = (v: V) => {
    if (!taskUnlocked(v.tIdx)) return false;
    if (v.vIdx === 0) return true;
    const prev = vids.filter((x) => x.taskId === v.taskId)[v.vIdx - 1];
    return !prev || vDone(prev);
  };

  // সক্রিয় ভিডিও: প্রথম অসম্পন্ন ও খোলা ভিডিও
  const firstOpen = vids.find((v) => !vDone(v) && vidUnlocked(v));
  const cur = vids.find((v) => v.key === activeKey) || firstOpen || null;

  useEffect(() => {
    if (!cur) return;
    const w = prog?.videos?.[cur.taskId]?.[cur.ytId]?.watchedSeconds || 0;
    setStartSec(w); lastSaved.current = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.key]);

  const onProg = useCallback((seconds: number) => {
    if (!user || !cur) return;
    const s = Math.floor(seconds);
    if (s - lastSaved.current >= 10) {
      lastSaved.current = s;
      const done = progRef.current?.videos?.[cur.taskId]?.[cur.ytId]?.completed || false;
      setDoc(doc(db, 'userProgress', user.uid), { videos: { [cur.taskId]: { [cur.ytId]: { watchedSeconds: s, completed: done } } } }, { merge: true }).catch(() => {});
    }
  }, [user, cur?.key]);

  const onDone = useCallback(async () => {
    if (!user || !cur) return;
    const ref = doc(db, 'userProgress', user.uid);
    try {
      await setDoc(ref, { videos: { [cur.taskId]: { [cur.ytId]: { completed: true, watchedSeconds: 0 } } } }, { merge: true });
    } catch {}
    const next = JSON.parse(JSON.stringify(progRef.current || {}));
    next.videos = next.videos || {}; next.videos[cur.taskId] = next.videos[cur.taskId] || {};
    next.videos[cur.taskId][cur.ytId] = { completed: true, watchedSeconds: 0 };
    const mine = vids.filter((x) => x.taskId === cur.taskId);
    if (mine.every((x) => next.videos[cur.taskId]?.[x.ytId]?.completed)) {
      next.associate = next.associate || {}; next.associate[cur.taskId] = { completed: true };
      try { await setDoc(ref, { associate: { [cur.taskId]: { completed: true } } }, { merge: true }); } catch {}
    }
    setProg(next); setActiveKey(null);
  }, [user, cur?.key, vids]);

  if (!ready || !vids.length) return null;
  const total = vids.length, doneN = vids.filter(vDone).length;

  return (
    <div className="w-full mt-3 space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="font-black text-[16px] leading-snug font-bengali bg-gradient-to-r from-amber-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">{(cur || vids[0]).taskTitle}</h3>
        <span className="text-emerald-300 text-[11px] font-bold font-bengali">{bn(doneN)}/{bn(total)} সম্পন্ন</span>
      </div>
      {vids.map((v, i) => {
        const done = vDone(v), open = vidUnlocked(v), active = cur?.key === v.key;
        const showTask = i === 0 || vids[i - 1].taskId !== v.taskId;
        return (
          <div key={v.key}>
            {showTask && i > 0 && <p className="text-[11px] text-cyan-200/80 font-bengali font-bold px-1 mb-1.5 mt-1">{v.taskTitle}</p>}
            {active ? (
              <div className="rounded-3xl border border-emerald-500/40 bg-white/[0.04] p-2 shadow-lg">
                <YouTubePlayer key={v.key} videoId={v.ytId} startSeconds={startSec} onProgress={onProg} onComplete={onDone} />
                <p className="text-white font-bold text-[13px] font-bengali px-2 pt-2 pb-1">{v.title}</p>
              </div>
            ) : (
              <button type="button" disabled={!open} onClick={() => setActiveKey(v.key)}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${open ? 'bg-white/5 border-white/10 active:scale-95' : 'bg-black/20 border-white/5 opacity-50'}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${done ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' : 'bg-white/5 border-white/10 text-white/60'}`}>
                  {done ? <CheckCircle2 size={18} /> : !open ? <Lock size={16} /> : <Play size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/30">ভিডিও {bn(v.vIdx + 1)}</p>
                  <p className="text-white text-[13px] font-bold truncate font-bengali">{v.title}</p>
                </div>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- নতুন হায়ারার্কি থেকে: অ্যাডমিনের বাছা চ্যানেল/ক্লাসের ভিডিও (settings/homeVideo) ----------
type LV = { id: string; ytId: string; title: string; group: string };

function LearnFeed({ rootId, heading }: { rootId: string; heading: string }) {
  const { user, userData } = useAuth();
  const [vids, setVids] = useState<LV[]>([]);
  const [prog, setProg] = useState<any>({});
  const [ready, setReady] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [startSec, setStartSec] = useState(0);
  const lastSaved = useRef(0);
  const progRef = useRef<any>({});
  progRef.current = prog;
  const role = userData?.role || 'user';

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const nodes: LearnNode[] = await loadAllNodes();
        const levels: Level[] = await loadLevels();
        const out: LV[] = [];
        const walk = (pid: string, group: string) => {
          nodes.filter((n) => n.parentId === pid && !n.hidden).sort((a, b) => (a.order || 0) - (b.order || 0)).forEach((n) => {
            if (!hasAccess(n, nodes, levels, role)) return;
            if (n.type === 'folder') walk(n.id, n.title);
            else if (n.type === 'video' && n.youtubeId) out.push({ id: n.id, ytId: n.youtubeId, title: n.title, group });
          });
        };
        const root = nodes.find((n) => n.id === rootId);
        if (!root) { setReady(true); return; }
        if (root.type === 'video') { if (root.youtubeId) out.push({ id: root.id, ytId: root.youtubeId, title: root.title, group: '' }); }
        else walk(rootId, root.title);
        const p = await getDoc(doc(db, 'userProgress', user.uid));
        setVids(out); setProg(p.exists() ? (p.data() as any).learn || {} : {}); setReady(true);
        void pathOf;
      } catch { setReady(true); }
    })();
  }, [user, rootId, role]);

  const vDone = (v: LV) => !!prog?.[v.id]?.d;
  const firstOpen = vids.find((v) => !vDone(v));
  const cur = vids.find((v) => v.id === activeKey) || firstOpen || null;

  useEffect(() => {
    if (!cur) return;
    setStartSec(prog?.[cur.id]?.s || 0); lastSaved.current = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.id]);

  const onProg = useCallback((seconds: number) => {
    if (!user || !cur) return;
    const s = Math.floor(seconds);
    if (s - lastSaved.current >= 10) {
      lastSaved.current = s;
      setDoc(doc(db, 'userProgress', user.uid), { learn: { [cur.id]: { s } } }, { merge: true }).catch(() => {});
    }
  }, [user, cur?.id]);

  const onDone = useCallback(async () => {
    if (!user || !cur) return;
    try { await setDoc(doc(db, 'userProgress', user.uid), { learn: { [cur.id]: { d: 1, t: Date.now() } } }, { merge: true }); } catch {}
    setProg({ ...(progRef.current || {}), [cur.id]: { d: 1, t: Date.now() } }); setActiveKey(null);
  }, [user, cur?.id]);

  if (!ready || !vids.length) return null;
  const doneN = vids.filter(vDone).length;
  return (
    <div className="w-full mt-3 space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="font-black text-[16px] leading-snug font-bengali bg-gradient-to-r from-amber-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">{heading}</h3>
        <span className="text-emerald-300 text-[11px] font-bold font-bengali">{bn(doneN)}/{bn(vids.length)} সম্পন্ন</span>
      </div>
      {vids.map((v, i) => {
        const done = vDone(v), active = cur?.id === v.id;
        const showG = v.group && (i === 0 || vids[i - 1].group !== v.group);
        return (
          <div key={v.id}>
            {showG && <p className="text-[11px] text-cyan-200/80 font-bengali font-bold px-1 mb-1.5 mt-1">{v.group}</p>}
            {active ? (
              <div className="rounded-3xl border border-emerald-500/40 bg-white/[0.04] p-2 shadow-lg">
                <YouTubePlayer key={v.id} videoId={v.ytId} startSeconds={startSec} onProgress={onProg} onComplete={onDone} />
                <p className="text-white font-bold text-[13px] font-bengali px-2 pt-2 pb-1">{v.title}</p>
              </div>
            ) : (
              <button type="button" onClick={() => setActiveKey(v.id)} className="w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all bg-white/5 border-white/10 active:scale-95">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${done ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' : 'bg-white/5 border-white/10 text-white/60'}`}>
                  {done ? <CheckCircle2 size={18} /> : <Play size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/30">ভিডিও {bn(i + 1)}</p>
                  <p className="text-white text-[13px] font-bold truncate font-bengali">{v.title}</p>
                </div>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function HomeVideoFeed() {
  const [cfg, setCfg] = useState<{ mode: string; nodeId: string; title: string } | null | undefined>(undefined);
  useEffect(() => {
    getDoc(doc(db, 'settings', 'homeVideo')).then((s) => {
      const d: any = s.exists() ? s.data() : {};
      setCfg({ mode: d.mode || 'membership', nodeId: d.nodeId || '', title: d.title || '' });
    }).catch(() => setCfg({ mode: 'membership', nodeId: '', title: '' }));
  }, []);
  if (cfg === undefined) return null;
  if (cfg.mode === 'off') return null;
  if (cfg.mode === 'learn' && cfg.nodeId) return <LearnFeed rootId={cfg.nodeId} heading={cfg.title} />;
  return <MembershipFeed />;
}
