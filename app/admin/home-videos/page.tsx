"use client";
import React, { useEffect, useMemo, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Film, Save, Loader2 } from 'lucide-react';
import { LearnNode, loadAllNodes, pathOf, descendants } from '@/lib/learn';

// হোম পেজের ভিডিও: নতুন হায়ারার্কির কোন চ্যানেল/ক্লাস (ফোল্ডার) হোমে দেখাবে তা এখান থেকে বাছুন
const box = 'w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white';

export default function AdminHomeVideos() {
  const [nodes, setNodes] = useState<LearnNode[]>([]);
  const [mode, setMode] = useState<'membership' | 'learn' | 'off'>('membership');
  const [nodeId, setNodeId] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    (async () => {
      try { setNodes(await loadAllNodes(true)); } catch {}
      try {
        const s = await getDoc(doc(db, 'settings', 'homeVideo'));
        if (s.exists()) { const d: any = s.data(); setMode(d.mode || 'membership'); setNodeId(d.nodeId || ''); setTitle(d.title || ''); }
      } catch {}
      setLoading(false);
    })();
  }, []);

  const options = useMemo(() => nodes
    .filter((n) => n.type === 'folder' || n.type === 'video')
    .map((n) => ({ n, label: pathOf(nodes, n.id).map((x) => x.title).join(' › '), cnt: n.type === 'video' ? 1 : descendants(nodes, n.id).filter((x) => x.type === 'video' && x.youtubeId).length }))
    .sort((a, b) => a.label.localeCompare(b.label, 'bn')), [nodes]);

  const pickNode = (id: string) => {
    setNodeId(id);
    const n = nodes.find((x) => x.id === id);
    if (n && !title) setTitle(n.title);
  };

  const save = async () => {
    if (mode === 'learn' && !nodeId) { setMsg('একটি চ্যানেল/ক্লাস বাছুন।'); return; }
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'homeVideo'), { mode, nodeId: mode === 'learn' ? nodeId : '', title: title.trim() });
      setMsg('✓ সেভ হয়েছে — হোম পেজে কয়েক মিনিটের মধ্যে দেখা যাবে।');
    } catch (e: any) { setMsg('সেভ হয়নি: ' + (e?.message || '')); }
    setSaving(false);
  };

  if (loading) return <div className="p-10 flex justify-center text-white"><Loader2 className="animate-spin" /></div>;
  return (
    <div className="p-4 md:p-8 text-white max-w-2xl space-y-5">
      <h1 className="text-2xl font-black flex items-center gap-2"><Film className="text-emerald-300" /> হোম পেজের ভিডিও</h1>
      <p className="text-white/60 text-sm">হোম পেজে ধারাবাহিকভাবে কোন ভিডিও-ক্লাস দেখাবে তা বাছুন। ইউজার এখানে দেখলেই তার অগ্রগতি সংরক্ষিত হয়।</p>

      <div className="space-y-2">
        {([['membership', 'আগের মতো — মেম্বারশিপ ম্যানেজমেন্ট (অ্যাসোসিয়েট) ভিডিও'], ['learn', 'নতুন হায়ারার্কি থেকে চ্যানেল/ক্লাস বাছব'], ['off', 'হোম পেজে কোনো ভিডিও দেখাব না']] as const).map(([k, l]) => (
          <label key={k} className="flex items-start gap-2 bg-white/5 border border-white/10 rounded-xl p-3 cursor-pointer">
            <input type="radio" checked={mode === k} onChange={() => setMode(k)} className="mt-1" /><span className="text-sm">{l}</span>
          </label>
        ))}
      </div>

      {mode === 'learn' && (
        <div className="space-y-3">
          <div>
            <p className="text-xs text-white/60 mb-1">চ্যানেল / ক্লাস (ফোল্ডার বা একটি ভিডিও)</p>
            <select value={nodeId} onChange={(e) => pickNode(e.target.value)} className={box}>
              <option value="">— বাছুন —</option>
              {options.map(({ n, label, cnt }) => <option key={n.id} value={n.id}>{label} ({cnt} ভিডিও)</option>)}
            </select>
          </div>
          <div>
            <p className="text-xs text-white/60 mb-1">হোমে দেখানোর শিরোনাম</p>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={box} placeholder="যেমন: ফাউন্ডেশন ক্লাস" />
          </div>
        </div>
      )}

      <button onClick={save} disabled={saving} className="bg-emerald-500 hover:bg-emerald-400 text-black font-black px-5 py-2 rounded-xl flex items-center gap-2 disabled:opacity-50">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} সেভ করুন
      </button>
      {msg && <p className="text-sm text-amber-200">{msg}</p>}
    </div>
  );
}
