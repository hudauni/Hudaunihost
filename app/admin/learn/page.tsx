"use client";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { db } from '@/lib/firebase';
import { collection, doc, addDoc, getDocs, writeBatch, serverTimestamp, DocumentReference } from 'firebase/firestore';
import {
  Folder, Plus, Pencil, Trash2, Eye, EyeOff, ArrowUp, ArrowDown, Copy, FolderInput, Search, ChevronRight, Home,
  PlayCircle, Headphones, FileText, FileDown, Link2, HelpCircle, Save, X, Link as LinkIcon, Loader2,
} from 'lucide-react';
import HudaSpinner from '@/components/HudaSpinner';
import {
  LearnNode, Level, NodeType, QuizQ, TYPE_INFO, loadAllNodes, loadLevels, kids, pathOf, descendants, ytId,
} from '@/lib/learn';

const ICONS: Record<NodeType, any> = { folder: Folder, video: PlayCircle, audio: Headphones, text: FileText, pdf: FileDown, link: Link2, quiz: HelpCircle };
const TYPES = Object.keys(TYPE_INFO) as NodeType[];

type Draft = {
  id?: string; parentId: string; type: NodeType; title: string; description: string; access: string; hidden: boolean;
  sequential: boolean; url: string; body: string; pass: number; questions: QuizQ[];
};
const blank = (parentId: string, type: NodeType = 'folder'): Draft => ({
  parentId, type, title: '', description: '', access: 'all', hidden: false, sequential: false, url: '', body: '', pass: 60, questions: [],
});

const input = 'w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-400 text-sm';

export default function AdminLearn() {
  const [nodes, setNodes] = useState<LearnNode[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [loading, setLoading] = useState(true);
  const [cur, setCur] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [moving, setMoving] = useState<LearnNode | null>(null);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const reload = useCallback(async () => {
    const [n, l] = await Promise.all([loadAllNodes(true), loadLevels()]);
    setNodes(n); setLevels(l);
  }, []);
  useEffect(() => { reload().finally(() => setLoading(false)); }, [reload]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };
  const path = useMemo(() => (cur ? pathOf(nodes, cur) : []), [nodes, cur]);
  const items = useMemo(() => kids(nodes, cur), [nodes, cur]);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? nodes.filter((n) => n.title.toLowerCase().includes(t)).slice(0, 40) : [];
  }, [q, nodes]);

  const nextOrder = (pid: string) => Math.max(0, ...kids(nodes, pid).map((n) => n.order || 0)) + 1;

  // ---------- সেভ ----------
  const save = async () => {
    if (!draft) return;
    const t = draft.title.trim();
    if (!t) return flash('শিরোনাম লিখুন।');
    const data: any = {
      parentId: draft.parentId, type: draft.type, title: t, description: draft.description.trim(),
      access: draft.access || 'all', hidden: draft.hidden,
    };
    if (draft.type === 'folder') data.sequential = draft.sequential;
    if (draft.type === 'video') {
      const y = ytId(draft.url);
      if (!y) return flash('ইউটিউব লিংক দিন।');
      data.youtubeId = y;
    }
    if (['audio', 'pdf', 'link'].includes(draft.type)) {
      if (!draft.url.trim()) return flash('লিংক দিন।');
      data.url = draft.url.trim();
    }
    if (draft.type === 'text') data.body = draft.body;
    if (draft.type === 'quiz') {
      const qs = draft.questions
        .map((x) => ({ q: x.q.trim(), options: x.options.map((o) => o.trim()).filter(Boolean), answer: x.answer }))
        .filter((x) => x.q && x.options.length >= 2);
      if (qs.some((x) => x.answer >= x.options.length)) return flash('কোনো প্রশ্নের সঠিক উত্তর বিকল্পের বাইরে।');
      data.questions = qs; data.pass = Math.max(1, Math.min(100, Number(draft.pass) || 60));
    }
    setBusy(true);
    try {
      if (draft.id) {
        const b = writeBatch(db);
        // পুরনো ক্ষেত্র মুছে নতুন ধরনের ক্ষেত্র বসাতে সম্পূর্ণ লেখা (order/createdAt রেখে)
        const old = nodes.find((n) => n.id === draft.id);
        b.set(doc(db, 'learnNodes', draft.id), { ...data, order: old?.order || 0, createdAt: (old as any)?.createdAt || serverTimestamp(), updatedAt: serverTimestamp() });
        await b.commit();
      } else {
        await addDoc(collection(db, 'learnNodes'), { ...data, order: nextOrder(draft.parentId), createdAt: serverTimestamp() });
      }
      setDraft(null); await reload(); flash('সেভ হয়েছে ✓');
    } catch { flash('সেভ হয়নি — ইন্টারনেট/অনুমতি দেখুন (Firestore নিয়ম যোগ করা হয়েছে কি?)'); }
    setBusy(false);
  };

  const edit = (n: LearnNode) => setDraft({
    id: n.id, parentId: n.parentId, type: n.type, title: n.title, description: n.description || '', access: n.access || 'all',
    hidden: !!n.hidden, sequential: !!n.sequential, url: n.type === 'video' ? (n.youtubeId || '') : (n.url || ''), body: n.body || '',
    pass: n.pass ?? 60, questions: (n.questions || []).map((x) => ({ ...x, options: [...x.options] })),
  });

  // ---------- মুছা / লুকানো / ক্রম / সরানো / কপি ----------
  const remove = async (n: LearnNode) => {
    const all = [n, ...descendants(nodes, n.id)];
    if (!window.confirm(`"${n.title}" মুছবেন?${all.length > 1 ? ` এর ভেতরের আরও ${all.length - 1}টি আইটেমও মুছে যাবে।` : ''}`)) return;
    setBusy(true);
    try {
      for (let i = 0; i < all.length; i += 400) {
        const b = writeBatch(db);
        all.slice(i, i + 400).forEach((x) => b.delete(doc(db, 'learnNodes', x.id)));
        await b.commit();
      }
      await reload(); flash('মোছা হয়েছে');
    } catch { flash('মোছা যায়নি'); }
    setBusy(false);
  };
  const toggleHide = async (n: LearnNode) => {
    setBusy(true);
    try { const b = writeBatch(db); b.update(doc(db, 'learnNodes', n.id), { hidden: !n.hidden }); await b.commit(); await reload(); } catch { flash('হয়নি'); }
    setBusy(false);
  };
  const shift = async (n: LearnNode, d: number) => {
    const sib = kids(nodes, n.parentId);
    const i = sib.findIndex((x) => x.id === n.id), j = i + d;
    if (j < 0 || j >= sib.length) return;
    const arr = sib.slice(); [arr[i], arr[j]] = [arr[j], arr[i]];
    setBusy(true);
    try {
      const b = writeBatch(db);
      arr.forEach((x, k) => b.update(doc(db, 'learnNodes', x.id), { order: k + 1 }));
      await b.commit(); await reload();
    } catch { flash('ক্রম বদলানো যায়নি'); }
    setBusy(false);
  };
  const moveTo = async (n: LearnNode, pid: string) => {
    setBusy(true);
    try {
      const b = writeBatch(db);
      b.update(doc(db, 'learnNodes', n.id), { parentId: pid, order: nextOrder(pid) });
      await b.commit(); setMoving(null); await reload(); flash('সরানো হয়েছে ✓');
    } catch { flash('সরানো যায়নি'); }
    setBusy(false);
  };
  const duplicate = async (n: LearnNode) => {
    setBusy(true);
    try {
      const subtree = descendants(nodes, n.id);
      const idMap = new Map<string, string>();
      const refs = new Map<string, DocumentReference>();
      [n, ...subtree].forEach((x) => { const r = doc(collection(db, 'learnNodes')); idMap.set(x.id, r.id); refs.set(x.id, r); });
      const all = [n, ...subtree];
      for (let i = 0; i < all.length; i += 400) {
        const b = writeBatch(db);
        all.slice(i, i + 400).forEach((x) => {
          const { id, ...rest } = x as any;
          const isTop = x.id === n.id;
          b.set(refs.get(x.id) as any, {
            ...rest,
            parentId: isTop ? n.parentId : (idMap.get(x.parentId) as string),
            title: isTop ? `${x.title} (কপি)` : x.title,
            order: isTop ? nextOrder(n.parentId) : x.order,
            createdAt: serverTimestamp(),
          });
        });
        await b.commit();
      }
      await reload(); flash('কপি হয়েছে ✓');
    } catch { flash('কপি করা যায়নি'); }
    setBusy(false);
  };
  const addToHome = async (n: LearnNode) => {
    setBusy(true);
    try {
      const s = await getDocs(collection(db, 'homeMenu'));
      await addDoc(collection(db, 'homeMenu'), { title: n.title, href: `/learn/?id=${n.id}`, type: 'link', order: s.size + 1 });
      flash('হোম মেনুতে যোগ হয়েছে ✓ (ক্রম বদলাতে Home Page মেনু দেখুন)');
    } catch { flash('যোগ করা যায়নি'); }
    setBusy(false);
  };
  const copyLink = async (n: LearnNode) => {
    const l = `/learn/?id=${n.id}`;
    try { await navigator.clipboard.writeText(l); flash(`লিংক কপি: ${l}`); } catch { flash(`লিংক: ${l}`); }
  };

  const folderOptions = useMemo(() => {
    const bad = moving ? new Set([moving.id, ...descendants(nodes, moving.id).map((x) => x.id)]) : new Set<string>();
    return nodes.filter((n) => n.type === 'folder' && !bad.has(n.id))
      .map((n) => ({ id: n.id, label: pathOf(nodes, n.id).map((p) => p.title).join(' › ') }))
      .sort((a, b) => a.label.localeCompare(b.label, 'bn'));
  }, [nodes, moving]);

  if (loading) return <div className="p-10 flex justify-center"><HudaSpinner /></div>;

  const Row = ({ n, showPath }: { n: LearnNode; showPath?: boolean }) => {
    const Icon = ICONS[n.type] || Folder;
    const cnt = n.type === 'folder' ? kids(nodes, n.id).length : 0;
    const lvl = n.access && n.access !== 'all' ? levels.find((l) => l.id === n.access)?.title || n.access : '';
    return (
      <div className={`bg-white/[0.04] border border-white/10 rounded-xl p-3 ${n.hidden ? 'opacity-50' : ''}`}>
        <div className="flex items-center gap-3">
          <button onClick={() => (n.type === 'folder' ? (setQ(''), setCur(n.id)) : edit(n))} className="flex items-center gap-3 flex-1 min-w-0 text-left">
            <span className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0"><Icon size={17} className="text-emerald-300" /></span>
            <span className="min-w-0">
              <span className="block font-bold truncate">{n.title}</span>
              <span className="block text-[11px] text-white/45 truncate">
                {TYPE_INFO[n.type].name}{n.type === 'folder' ? ` · ${cnt}টি আইটেম${n.sequential ? ' · ক্রমানুসারে আনলক' : ''}` : ''}{lvl ? ` · লেভেল: ${lvl}` : ''}{n.hidden ? ' · লুকানো' : ''}
                {showPath ? ` · ${pathOf(nodes, n.id).slice(0, -1).map((p) => p.title).join(' › ') || 'শুরু'}` : ''}
              </span>
            </span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {!showPath && <>
            <button title="উপরে" onClick={() => shift(n, -1)} className="p-1.5 rounded-lg bg-black/30"><ArrowUp size={14} /></button>
            <button title="নিচে" onClick={() => shift(n, 1)} className="p-1.5 rounded-lg bg-black/30"><ArrowDown size={14} /></button>
          </>}
          <button title="সম্পাদনা" onClick={() => edit(n)} className="p-1.5 rounded-lg bg-black/30"><Pencil size={14} /></button>
          <button title={n.hidden ? 'দেখানো' : 'লুকানো'} onClick={() => toggleHide(n)} className="p-1.5 rounded-lg bg-black/30">{n.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
          <button title="কপি" onClick={() => duplicate(n)} className="p-1.5 rounded-lg bg-black/30"><Copy size={14} /></button>
          <button title="অন্য ফোল্ডারে সরান" onClick={() => setMoving(n)} className="p-1.5 rounded-lg bg-black/30"><FolderInput size={14} /></button>
          <button title="লিংক কপি" onClick={() => copyLink(n)} className="p-1.5 rounded-lg bg-black/30"><LinkIcon size={14} /></button>
          {!n.parentId && n.type === 'folder' && <button onClick={() => addToHome(n)} className="px-2.5 py-1.5 rounded-lg bg-amber-400/15 text-amber-200 text-[11px] font-bold">হোম মেনুতে যোগ</button>}
          <button title="মুছুন" onClick={() => remove(n)} className="p-1.5 rounded-lg bg-red-500/20 text-red-300 ml-auto"><Trash2 size={14} /></button>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 max-w-3xl text-white font-bengali space-y-5">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Folder /> নতুন হায়ারার্কি (শিক্ষা কন্টেন্ট)</h1>
      <p className="text-sm text-white/60">ফোল্ডারের ভেতর ফোল্ডার বানান; প্রতিটিতে ভিডিও, অডিও, লেখা, পিডিএফ, লিংক ও কুইজ রাখুন। ইউজারের দিকের পেজ: <span dir="ltr" className="text-amber-200">/learn/</span>। সর্বোচ্চ স্তরের ফোল্ডারে "হোম মেনুতে যোগ" চাপলে হোমে বোতাম হয়ে যাবে।</p>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="সব আইটেমের মধ্যে খুঁজুন…" className={`${input} pl-9`} />
      </div>

      {q.trim() ? (
        <div className="space-y-2">
          {results.length === 0 && <p className="text-white/40 text-sm">কিছু পাওয়া যায়নি।</p>}
          {results.map((n) => <Row key={n.id} n={n} showPath />)}
        </div>
      ) : (
        <>
          <div className="flex items-center flex-wrap gap-1 text-[13px] text-white/60">
            <button onClick={() => setCur('')} className="flex items-center gap-1 hover:text-amber-200"><Home size={13} /> শুরু</button>
            {path.map((p) => <React.Fragment key={p.id}><ChevronRight size={13} /><button onClick={() => setCur(p.id)} className="hover:text-amber-200">{p.title}</button></React.Fragment>)}
          </div>

          <div className="space-y-2">
            {items.length === 0 && <p className="text-white/40 text-sm py-6 text-center">এখানে এখনো কিছু নেই।</p>}
            {items.map((n) => <Row key={n.id} n={n} />)}
          </div>

          <button onClick={() => setDraft(blank(cur))} className="px-4 py-2.5 bg-emerald-600 rounded-xl font-bold flex items-center gap-2"><Plus size={16} /> এই জায়গায় নতুন আইটেম</button>
        </>
      )}

      {msg && <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-black/85 border border-white/15 text-white text-sm px-4 py-2 rounded-xl z-[80] max-w-[90vw]">{msg}</div>}
      {busy && <div className="fixed top-4 right-4 z-[80]"><Loader2 className="animate-spin text-amber-200" /></div>}

      {/* ---------- সরানোর ডায়ালগ ---------- */}
      {moving && (
        <div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0b2f2f] border border-white/15 rounded-2xl p-5 w-full max-w-md space-y-3">
            <h3 className="font-bold">"{moving.title}" কোথায় সরাবেন?</h3>
            <div className="max-h-72 overflow-y-auto space-y-1.5">
              <button onClick={() => moveTo(moving, '')} className="w-full text-left px-3 py-2 rounded-lg bg-black/30 hover:bg-emerald-500/15 text-sm">শুরু (সর্বোচ্চ স্তর)</button>
              {folderOptions.map((f) => <button key={f.id} onClick={() => moveTo(moving, f.id)} className="w-full text-left px-3 py-2 rounded-lg bg-black/30 hover:bg-emerald-500/15 text-sm">{f.label}</button>)}
            </div>
            <button onClick={() => setMoving(null)} className="px-4 py-2 rounded-lg bg-white/10 text-sm">বন্ধ</button>
          </div>
        </div>
      )}

      {/* ---------- যোগ/সম্পাদনা ফর্ম ---------- */}
      {draft && (
        <div className="fixed inset-0 z-[70] bg-black/70 overflow-y-auto p-4">
          <div className="bg-[#0b2f2f] border border-white/15 rounded-2xl p-5 w-full max-w-xl mx-auto space-y-3 my-6">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">{draft.id ? 'সম্পাদনা' : 'নতুন আইটেম'}</h3>
              <button onClick={() => setDraft(null)} className="p-1.5 rounded-lg bg-white/10"><X size={16} /></button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {TYPES.map((t) => { const I = ICONS[t]; return (
                <button key={t} onClick={() => setDraft({ ...draft, type: t })} className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 ${draft.type === t ? 'border-emerald-400 bg-emerald-500/15' : 'border-white/10 bg-black/30'}`}><I size={13} />{TYPE_INFO[t].name}</button>
              ); })}
            </div>

            <input className={input} placeholder="শিরোনাম" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <textarea className={input} rows={2} placeholder="সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />

            {draft.type === 'video' && <input className={input} dir="ltr" placeholder="ইউটিউব ভিডিওর লিংক" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />}
            {draft.type === 'audio' && <input className={input} dir="ltr" placeholder="অডিও ফাইলের সরাসরি লিংক (.mp3)" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />}
            {draft.type === 'pdf' && <input className={input} dir="ltr" placeholder="পিডিএফের লিংক (যেমন Google Drive শেয়ার লিংক)" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />}
            {draft.type === 'link' && <input className={input} dir="ltr" placeholder="https://..." value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />}
            {draft.type === 'text' && <textarea className={input} rows={8} placeholder="লেখা" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />}

            {draft.type === 'folder' && (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.sequential} onChange={(e) => setDraft({ ...draft, sequential: e.target.checked })} /> ক্রমানুসারে আনলক (আগেরটি সম্পন্ন না করলে পরেরটি বন্ধ)</label>
            )}

            {draft.type === 'quiz' && (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm">পাস নম্বর (%): <input type="number" min={1} max={100} className={`${input} !w-24`} value={draft.pass} onChange={(e) => setDraft({ ...draft, pass: Number(e.target.value) })} /></label>
                {draft.questions.map((qq, i) => (
                  <div key={i} className="bg-black/25 border border-white/10 rounded-xl p-3 space-y-2">
                    <div className="flex gap-2">
                      <textarea className={input} rows={2} placeholder={`প্রশ্ন ${i + 1}`} value={qq.q} onChange={(e) => setDraft({ ...draft, questions: draft.questions.map((x, k) => k === i ? { ...x, q: e.target.value } : x) })} />
                      <button onClick={() => setDraft({ ...draft, questions: draft.questions.filter((_, k) => k !== i) })} className="p-2 rounded-lg bg-red-500/20 text-red-300 h-fit"><Trash2 size={14} /></button>
                    </div>
                    {qq.options.map((o, k) => (
                      <div key={k} className="flex items-center gap-2">
                        <input type="radio" name={`ans${i}`} checked={qq.answer === k} onChange={() => setDraft({ ...draft, questions: draft.questions.map((x, m) => m === i ? { ...x, answer: k } : x) })} title="সঠিক উত্তর" />
                        <input className={input} placeholder={`বিকল্প ${k + 1}`} value={o} onChange={(e) => setDraft({ ...draft, questions: draft.questions.map((x, m) => m === i ? { ...x, options: x.options.map((y, z) => z === k ? e.target.value : y) } : x) })} />
                      </div>
                    ))}
                    {qq.options.length < 6 && <button onClick={() => setDraft({ ...draft, questions: draft.questions.map((x, m) => m === i ? { ...x, options: [...x.options, ''] } : x) })} className="text-xs text-emerald-300">+ বিকল্প যোগ</button>}
                    <p className="text-[11px] text-white/40">গোল চিহ্ন দিয়ে সঠিক উত্তর বাছুন।</p>
                  </div>
                ))}
                <button onClick={() => setDraft({ ...draft, questions: [...draft.questions, { q: '', options: ['', '', '', ''], answer: 0 }] })} className="px-3 py-2 rounded-lg bg-white/10 text-sm font-bold">+ প্রশ্ন যোগ</button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="text-[12px] text-white/60">কে দেখতে পারবে</label>
                <select className={input} value={draft.access} onChange={(e) => setDraft({ ...draft, access: e.target.value })}>
                  <option value="all">সবাই</option>
                  {levels.map((l) => <option key={l.id} value={l.id}>{l.title} ও তার উপরের লেভেল</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm pt-4"><input type="checkbox" checked={draft.hidden} onChange={(e) => setDraft({ ...draft, hidden: e.target.checked })} /> লুকিয়ে রাখুন (ইউজার দেখবে না)</label>
            </div>

            <div className="flex gap-2 pt-1">
              <button onClick={save} disabled={busy} className="px-5 py-2.5 bg-emerald-600 rounded-xl font-bold flex items-center gap-2 disabled:opacity-50"><Save size={16} /> সেভ করুন</button>
              <button onClick={() => setDraft(null)} className="px-4 py-2.5 bg-white/10 rounded-xl text-sm">বাতিল</button>
            </div>
            {msg && <p className="text-amber-200 text-sm">{msg}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
