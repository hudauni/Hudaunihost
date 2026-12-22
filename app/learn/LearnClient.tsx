"use client";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Folder, PlayCircle, Headphones, FileText, FileDown, Link2, HelpCircle, Lock, CheckCircle2,
  ChevronRight, ChevronLeft, Search, Home, ExternalLink,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import HudaSpinner from '@/components/HudaSpinner';
import YouTubePlayer from '@/components/YouTubePlayer';
import { useAuth } from '@/context/AuthContext';
import {
  LearnNode, Level, Progress, NodeType, loadAllNodes, loadLevels, loadProgress, saveDone, kids, pathOf,
  hasAccess, accessLabel, folderStats, isDone, isLocked,
} from '@/lib/learn';

const ICONS: Record<NodeType, any> = { folder: Folder, video: PlayCircle, audio: Headphones, text: FileText, pdf: FileDown, link: Link2, quiz: HelpCircle };
const bn = (n: number | string) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);
const href = (id?: string) => (id ? `/learn/?id=${id}` : '/learn/');

export default function LearnClient() {
  const sp = useSearchParams();
  const id = sp.get('id') || '';
  const router = useRouter();
  const { user, userData, loading: authLoading } = useAuth();
  const role: string = userData?.role || 'associate';

  const [nodes, setNodes] = useState<LearnNode[] | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [prog, setProg] = useState<Progress>({});
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    let dead = false;
    (async () => {
      try {
        const [n, l, p] = await Promise.all([loadAllNodes(), loadLevels(), loadProgress(user.uid)]);
        if (dead) return;
        setNodes(n); setLevels(l); setProg(p);
      } catch { if (!dead) setErr('ডেটা আনা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।'); }
    })();
    return () => { dead = true; };
  }, [user]);

  const markDone = useCallback(async (nodeId: string, extra: { s?: number } = {}) => {
    if (!user) return;
    setProg((p) => ({ ...p, [nodeId]: { d: 1, t: Date.now(), ...extra } }));
    try { await saveDone(user.uid, nodeId, extra); } catch {}
  }, [user]);

  if (authLoading || (!nodes && !err)) {
    return <div className="min-h-screen bg-[#001a1a] flex items-center justify-center"><HudaSpinner /></div>;
  }
  if (err || !nodes) {
    return <div className="min-h-screen bg-[#001a1a] flex items-center justify-center text-amber-100 font-bengali p-6 text-center">{err}</div>;
  }

  const visible = (n: LearnNode) => !n.hidden && (role === 'admin' || !pathOf(nodes, n.id).some((p) => p.hidden));
  const node = id ? nodes.find((n) => n.id === id) : null;
  const ancestors = node ? pathOf(nodes, node.id) : [];
  const blockedBy = node && (
    (!visible(node) && role !== 'admin') ? 'hidden'
      : !hasAccess(node, nodes, levels, role) ? 'level'
        : ancestors.some((a) => isLocked(nodes, a, prog, levels, role)) ? 'lock' : ''
  );

  const Crumbs = () => (
    <div className="flex items-center flex-wrap gap-1 text-[12px] text-white/50 font-bengali mb-4">
      <Link href="/learn/" className="hover:text-amber-200 flex items-center gap-1"><Home size={12} /> শুরু</Link>
      {ancestors.slice(0, node && node.type === 'folder' ? ancestors.length - 1 : ancestors.length - 1).map((a) => (
        <React.Fragment key={a.id}><ChevronRight size={12} /><Link href={href(a.id)} className="hover:text-amber-200">{a.title}</Link></React.Fragment>
      ))}
    </div>
  );

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen bg-[#001a1a] flex flex-col font-bengali">
      <Navbar showHome />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-5 lg:pt-28 pb-20">{children}</main>
    </div>
  );

  if (node && blockedBy) {
    const msg = blockedBy === 'level' ? 'এই অংশ দেখতে উচ্চতর মেম্বারশিপ লেভেল প্রয়োজন।'
      : blockedBy === 'lock' ? 'আগের ধাপগুলো সম্পন্ন করলে এটি খুলবে।' : 'এই অংশ পাওয়া যায়নি।';
    return shell(<><Crumbs /><div className="text-center text-amber-100 py-16"><Lock className="mx-auto mb-3 text-amber-200" />{msg}<div className="mt-5"><button onClick={() => router.back()} className="btn3d px-6 py-2.5 rounded-full text-amber-200 font-bold">ফিরে যান</button></div></div></>);
  }
  if (id && !node) {
    return shell(<div className="text-center text-amber-100 py-16">এই অংশ পাওয়া যায়নি।<div className="mt-5"><Link href="/learn/" className="btn3d inline-block px-6 py-2.5 rounded-full text-amber-200 font-bold">শুরুতে যান</Link></div></div>);
  }

  // ---------- ফোল্ডার / সর্বোচ্চ স্তর ----------
  if (!node || node.type === 'folder') {
    const items = kids(nodes, node ? node.id : '').filter((n) => visible(n));
    const st = node ? folderStats(nodes, node.id, prog, levels, role) : null;
    const ql = q.trim().toLowerCase();
    const results = ql
      ? nodes.filter((n) => visible(n) && hasAccess(n, nodes, levels, role) && n.title.toLowerCase().includes(ql)).slice(0, 40)
      : [];
    const list = ql ? results : items;
    return shell(
      <>
        {node && <Crumbs />}
        <div className="mb-5">
          <h1 className="text-2xl font-black text-amber-200 leading-tight">{node ? node.title : 'শিক্ষা ও কন্টেন্ট'}</h1>
          {node?.description && <p className="text-white/70 text-sm mt-1 whitespace-pre-wrap">{node.description}</p>}
          {st && st.total > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-[12px] text-white/60 mb-1"><span>অগ্রগতি: {bn(st.done)}/{bn(st.total)}</span><span className="text-amber-200 font-bold">{bn(st.pct)}%</span></div>
              <div className="h-2 bg-white/10 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-amber-300 to-emerald-400" style={{ width: `${st.pct}%` }} /></div>
            </div>
          )}
        </div>

        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="সব কন্টেন্টের মধ্যে খুঁজুন…"
            className="w-full bg-white/5 border border-white/10 rounded-full pl-9 pr-4 py-2.5 text-white placeholder-white/30 outline-none focus:border-amber-300/50 text-sm" />
        </div>

        {list.length === 0 && <p className="text-center text-white/40 py-14 text-sm">{ql ? 'কিছু পাওয়া যায়নি।' : 'এখানে এখনো কিছু যোগ করা হয়নি।'}</p>}

        <div className="space-y-2.5">
          {list.map((n) => {
            const Icon = ICONS[n.type] || Folder;
            const okAccess = hasAccess(n, nodes, levels, role);
            const locked = okAccess && isLocked(nodes, n, prog, levels, role);
            const dn = isDone(nodes, n, prog, levels, role);
            const fs = n.type === 'folder' ? folderStats(nodes, n.id, prog, levels, role) : null;
            const lvl = accessLabel(n, levels);
            const inner = (
              <div className={`btn3d flex items-center gap-3 rounded-2xl px-4 py-3 ${(!okAccess || locked) ? 'opacity-60' : ''}`}>
                <span className="w-10 h-10 rounded-full bg-black/25 border border-amber-200/30 flex items-center justify-center shrink-0">
                  {!okAccess || locked ? <Lock size={17} className="text-amber-200/80" /> : <Icon size={18} className="text-amber-200" />}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-white font-bold text-[15px] leading-snug break-words">{n.title}</span>
                  <span className="block text-[11px] text-white/50 mt-0.5">
                    {ql && pathOf(nodes, n.id).slice(0, -1).map((p) => p.title).join(' › ')}
                    {ql && ' · '}
                    {!okAccess ? `${lvl || 'উচ্চতর'} লেভেল প্রয়োজন` : locked ? 'আগের ধাপ সম্পন্ন করুন' : fs ? `${bn(fs.done)}/${bn(fs.total)} সম্পন্ন` : ''}
                  </span>
                </span>
                {dn ? <CheckCircle2 size={20} className="text-emerald-400 shrink-0" /> : <ChevronRight size={18} className="text-white/30 shrink-0" />}
              </div>
            );
            return (!okAccess || locked) ? <div key={n.id}>{inner}</div> : <Link key={n.id} href={href(n.id)} className="block">{inner}</Link>;
          })}
        </div>
      </>
    );
  }

  // ---------- কন্টেন্ট পাতা ----------
  const done = !!prog[node.id]?.d;
  const sib = kids(nodes, node.parentId).filter((n) => visible(n) && hasAccess(n, nodes, levels, role));
  const idx = sib.findIndex((n) => n.id === node.id);
  const next = idx >= 0 ? sib[idx + 1] : undefined;
  const prev = idx > 0 ? sib[idx - 1] : undefined;
  const seq = !!nodes.find((n) => n.id === node.parentId)?.sequential && role !== 'admin';

  return shell(
    <>
      <Crumbs />
      <h1 className="text-xl font-black text-amber-200 leading-snug mb-1">{node.title}</h1>
      {node.description && <p className="text-white/70 text-sm mb-3 whitespace-pre-wrap">{node.description}</p>}

      <div className="mt-3">
        {node.type === 'video' && node.youtubeId && (
          <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden border border-white/10">
            <YouTubePlayer key={node.youtubeId} videoId={node.youtubeId} onComplete={() => markDone(node.id)} />
          </div>
        )}

        {node.type === 'audio' && node.url && (
          <audio controls preload="none" src={node.url} onEnded={() => markDone(node.id)} className="w-full" />
        )}

        {node.type === 'text' && (
          <div className="text-white/90 leading-relaxed text-[16px] whitespace-pre-wrap bg-white/[0.04] border border-white/10 rounded-2xl p-5">{node.body}</div>
        )}

        {(node.type === 'pdf' || node.type === 'link') && node.url && (
          <a href={node.url} target="_blank" rel="noopener noreferrer" onClick={() => markDone(node.id)}
            className="btn3d inline-flex items-center gap-2 px-6 py-3 rounded-full text-amber-200 font-bold">
            <ExternalLink size={16} /> {node.type === 'pdf' ? 'পিডিএফ খুলুন' : 'লিংক খুলুন'}
          </a>
        )}

        {node.type === 'quiz' && <Quiz key={node.id} node={node} prev={prog[node.id]} onPass={(s) => markDone(node.id, { s })} />}
      </div>

      {node.type !== 'video' && node.type !== 'quiz' && !done && (node.type === 'text' || node.type === 'audio') && (
        <button onClick={() => markDone(node.id)} className="btn3d mt-5 px-6 py-2.5 rounded-full text-amber-200 font-bold">সম্পন্ন করেছি ✓</button>
      )}
      {done && <p className="mt-4 text-emerald-300 text-sm font-bold flex items-center gap-1"><CheckCircle2 size={16} /> সম্পন্ন</p>}

      <div className="flex items-center justify-between gap-3 mt-8">
        {prev ? <Link href={href(prev.id)} className="btn3d flex items-center gap-1 px-4 py-2 rounded-full text-amber-200 text-sm font-bold"><ChevronLeft size={16} /> আগেরটি</Link> : <span />}
        {!next
          ? <Link href={href(node.parentId)} className="btn3d px-4 py-2 rounded-full text-amber-200 text-sm font-bold">ফোল্ডারে ফিরুন</Link>
          : (seq && !done)
            ? <span className="text-white/40 text-[12px] text-right">এটি সম্পন্ন করলে পরেরটি খুলবে</span>
            : <Link href={href(next.id)} className="btn3d flex items-center gap-1 px-4 py-2 rounded-full text-amber-200 text-sm font-bold">পরেরটি <ChevronRight size={16} /></Link>}
      </div>
    </>
  );
}

function Quiz({ node, prev, onPass }: { node: LearnNode; prev?: { d?: number; s?: number }; onPass: (score: number) => void }) {
  const qs = node.questions || [];
  const pass = node.pass ?? 60;
  const [ans, setAns] = useState<Record<number, number>>({});
  const [result, setResult] = useState<number | null>(null);
  const bnn = (n: number) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);

  if (qs.length === 0) return <p className="text-white/50 text-sm">এই কুইজে এখনো প্রশ্ন যোগ হয়নি।</p>;

  const submit = () => {
    let ok = 0;
    qs.forEach((q, i) => { if (ans[i] === q.answer) ok++; });
    const pct = Math.round((ok / qs.length) * 100);
    setResult(pct);
    if (pct >= pass) onPass(pct);
  };

  return (
    <div className="space-y-5">
      {prev?.d && <p className="text-emerald-300 text-sm">আগে পাস করেছেন{prev.s != null ? ` (${bnn(prev.s)}%)` : ''}। চাইলে আবার দিতে পারেন।</p>}
      {qs.map((q, i) => (
        <div key={i} className="bg-white/[0.04] border border-white/10 rounded-2xl p-4">
          <p className="text-white font-bold mb-3">{bnn(i + 1)}। {q.q}</p>
          <div className="space-y-2">
            {q.options.map((o, k) => {
              const sel = ans[i] === k;
              const show = result !== null;
              const right = show && k === q.answer;
              const wrong = show && sel && k !== q.answer;
              return (
                <button key={k} disabled={show} onClick={() => setAns((a) => ({ ...a, [i]: k }))}
                  className={`w-full text-left px-4 py-2.5 rounded-xl border text-[14px] transition-all ${right ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100' : wrong ? 'border-red-400 bg-red-500/15 text-red-100' : sel ? 'border-amber-300 bg-amber-300/10 text-amber-100' : 'border-white/10 bg-black/20 text-white/85'}`}>
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {result === null ? (
        <button onClick={submit} disabled={Object.keys(ans).length < qs.length} className="btn3d px-7 py-3 rounded-full text-amber-200 font-bold disabled:opacity-40">জমা দিন</button>
      ) : (
        <div className="text-center">
          <p className={`text-xl font-black ${result >= pass ? 'text-emerald-300' : 'text-red-300'}`}>স্কোর: {bnn(result)}% {result >= pass ? '— পাস ✓' : `— পাস নম্বর ${bnn(pass)}%`}</p>
          {result < pass && <button onClick={() => { setAns({}); setResult(null); }} className="btn3d mt-3 px-6 py-2.5 rounded-full text-amber-200 font-bold">আবার চেষ্টা করুন</button>}
        </div>
      )}
    </div>
  );
}
