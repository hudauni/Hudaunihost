"use client";
import React, { useEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { TAJWEED, parseTajweed, stripBismillahSegs, TAFSIRS, fetchTafsirAyah, type Word } from '@/lib/quranExtras';

const bnNum = (n: number) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);

// রঙিন তাজউইদ লেখা
export function TajweedText({ text, strip }: { text: string; strip: boolean }) {
  let segs = parseTajweed(text);
  if (strip) segs = stripBismillahSegs(segs);
  return <>{segs.map((s, i) => (s.k && TAJWEED[s.k] ? <span key={i} style={{ color: TAJWEED[s.k].c }}>{s.t}</span> : <React.Fragment key={i}>{s.t}</React.Fragment>))}</>;
}

// শব্দে শব্দে: ডান থেকে বামে সাজানো, প্রতি শব্দের নিচে বাংলা অর্থ
export function WordByWord({ words, size, bnSize }: { words: Word[]; size: number; bnSize: number }) {
  return (
    <div dir="rtl" className="flex flex-wrap gap-x-5 gap-y-4 justify-start">
      {words.map((w, i) => (
        <div key={i} className="flex flex-col items-center text-center min-w-[44px]">
          <span style={{ fontSize: `${size}px` }} className="text-white font-serif leading-[1.6]">{w.ar}</span>
          {w.tr && <span dir="ltr" className="text-[10px] text-emerald-300/50">{w.tr}</span>}
          <span dir="ltr" style={{ fontSize: `${Math.max(11, bnSize - 5)}px` }} className="text-amber-200/80 font-bengali leading-tight mt-0.5 max-w-[110px]">{w.bn}</span>
        </div>
      ))}
    </div>
  );
}

export function TajweedLegend({ onClose }: { onClose: () => void }) {
  const seen = new Set<string>();
  const items = Object.entries(TAJWEED).filter(([, v]) => (seen.has(v.n) ? false : (seen.add(v.n), true)));
  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[75vh] overflow-y-auto bg-[#002b2b] border-t border-white/10 rounded-t-3xl p-5">
        <div className="flex items-center justify-between mb-3"><h3 className="text-white font-bold font-bengali">তাজউইদের রঙ</h3><button onClick={onClose} className="p-2 text-white/50"><X size={18} /></button></div>
        <div className="space-y-2">
          {items.map(([k, v]) => (
            <div key={k} className="flex items-center gap-3"><span className="w-4 h-4 rounded-full shrink-0" style={{ background: v.c }} /><span className="text-white/80 text-sm font-bengali">{v.n}</span></div>
          ))}
        </div>
        <p className="text-[10px] text-white/30 mt-4 font-bengali">রঙের উৎস: AlQuran.cloud তাজউইদ সংস্করণ। রঙ দেখে সাধারণ অনুশীলনে সাহায্য হয়; নির্ভুল তিলাওয়াতের জন্য শিক্ষকের কাছ থেকে শিখুন।</p>
      </div>
    </div>
  );
}

// তাফসির: নিচ থেকে ওঠা পাতা
export function TafsirSheet({ s, a, count, sName, ed, setEd, onGo, onClose, local }: {
  s: number; a: number; count: number; sName: string; ed: string; setEd: (v: string) => void;
  onGo: (a: number) => void; onClose: () => void; local?: (ed: string, s: number, a: number) => Promise<string | null>;
}) {
  const [text, setText] = useState(''); const [busy, setBusy] = useState(true); const [err, setErr] = useState('');
  const seq = useRef(0);
  useEffect(() => {
    const my = ++seq.current; setBusy(true); setErr(''); setText('');
    (async () => {
      try {
        let t: string | null = null;
        if (local) t = await local(ed, s, a);
        if (!t) t = await fetchTafsirAyah(ed, s, a);
        if (seq.current === my) setText(t || '');
      } catch { if (seq.current === my) setErr('তাফসির আনা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।'); }
      finally { if (seq.current === my) setBusy(false); }
    })();
  }, [ed, s, a, local]);
  const dir = TAFSIRS.find((t) => t.id === ed)?.lang === 'ar' ? 'rtl' : 'ltr';
  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full max-w-2xl h-[78vh] flex flex-col bg-[#002b2b] border-t border-white/10 rounded-t-3xl">
        <div className="p-4 border-b border-white/10 flex items-center gap-2">
          <button onClick={() => a > 1 && onGo(a - 1)} disabled={a <= 1} className="p-2 rounded-full bg-white/5 text-white disabled:opacity-30"><ChevronLeft size={18} /></button>
          <div className="flex-1 text-center"><p className="text-emerald-400 font-bold font-bengali text-sm">{sName} — আয়াত {bnNum(a)}</p><p className="text-white/30 text-[10px] font-bengali">তাফসির</p></div>
          <button onClick={() => a < count && onGo(a + 1)} disabled={a >= count} className="p-2 rounded-full bg-white/5 text-white disabled:opacity-30"><ChevronRight size={18} /></button>
          <button onClick={onClose} className="p-2 text-white/50"><X size={18} /></button>
        </div>
        <div className="px-4 pt-3">
          <select value={ed} onChange={(e) => setEd(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm font-bengali">
            {TAFSIRS.map((t) => <option key={t.id} value={t.id} className="bg-[#002b2b]">{t.name}</option>)}
          </select>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {busy && <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500" /></div>}
          {err && <p className="text-red-300 text-sm font-bengali">{err}</p>}
          {!busy && !err && !text && <p className="text-white/40 text-sm font-bengali">এই আয়াতের জন্য এই তাফসিরে আলাদা ব্যাখ্যা নেই (আগের কোনো আয়াতের ব্যাখ্যায় একসাথে থাকতে পারে)। অন্য তাফসির বা আগের আয়াত দেখুন।</p>}
          {text && <p dir={dir} className="text-white/85 font-bengali leading-[1.9] whitespace-pre-wrap text-[16px]">{text}</p>}
        </div>
      </div>
    </div>
  );
}

// স্ক্রলবার: ডানদিকে টেনে সরানো যায়; টানার সময় সূরা-আয়াত দেখায়
export function QuranScrubber({ label }: { label: () => string }) {
  const [frac, setFrac] = useState(0); const [drag, setDrag] = useState(false); const [lab, setLab] = useState('');
  const track = useRef<HTMLDivElement>(null); const dragRef = useRef(false);
  useEffect(() => {
    let id = 0;
    const loop = () => {
      const d = document.documentElement; const max = d.scrollHeight - window.innerHeight;
      if (!dragRef.current) setFrac(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
      setLab(label());
      id = window.setTimeout(loop, 160);
    };
    loop(); return () => clearTimeout(id);
  }, [label]);
  const move = (clientY: number) => {
    const r = track.current!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
    setFrac(f); const d = document.documentElement;
    window.scrollTo(0, f * (d.scrollHeight - window.innerHeight));
  };
  return (
    <div className="fixed right-0 z-[70] w-9 select-none" style={{ top: 130, bottom: 24, touchAction: 'none' }}
      onPointerDown={(e) => { dragRef.current = true; setDrag(true); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); move(e.clientY); }}
      onPointerMove={(e) => { if (dragRef.current) move(e.clientY); }}
      onPointerUp={() => { dragRef.current = false; setDrag(false); }} onPointerCancel={() => { dragRef.current = false; setDrag(false); }}>
      <div ref={track} className="absolute right-[10px] top-0 bottom-0 w-[4px] rounded-full bg-white/10" />
      <div className="absolute right-[5px] w-[14px] h-[44px] rounded-full border border-emerald-300/50 bg-emerald-500/60 shadow-lg" style={{ top: `calc(${frac * 100}% - ${frac * 44}px)` }} />
      {drag && lab && <div className="absolute right-10 px-3 py-1.5 rounded-xl bg-black/80 border border-emerald-400/40 text-emerald-300 text-xs font-bengali whitespace-nowrap" style={{ top: `calc(${frac * 100}% - ${frac * 44}px)` }}>{lab}</div>}
    </div>
  );
}
