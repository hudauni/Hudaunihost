"use client";
import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SIDE_ICONS, SideBtn } from '@/lib/sideButtons';

// কাস্টম আইকন: ইমোজি/লেখা, ছবির লিংক (https://…), অথবা SVG কোড
export function customSrc(c: string): { kind: 'img' | 'text'; v: string } {
  const t = c.trim();
  if (/^<svg[\s>]/i.test(t)) {
    const svg = t.replace(/currentColor/g, '#fde68a').replace(/<script[\s\S]*?<\/script>/gi, '');
    return { kind: 'img', v: 'data:image/svg+xml;utf8,' + encodeURIComponent(svg) };
  }
  if (/^(https?:\/\/|data:image\/)/i.test(t)) return { kind: 'img', v: t };
  return { kind: 'text', v: t };
}

export function BtnIcon({ b, size = 21, className = 'text-amber-200 drop-shadow' }: { b: SideBtn; size?: number; className?: string }) {
  if (b.custom) {
    const c = customSrc(b.custom);
    if (c.kind === 'img') return <img src={c.v} alt="" width={size + 3} height={size + 3} style={{ width: size + 3, height: size + 3, objectFit: 'contain' }} />;
    return <span style={{ fontSize: size, lineHeight: 1 }}>{c.v.slice(0, 4)}</span>;
  }
  const Icon = (SIDE_ICONS[b.icon] || SIDE_ICONS.star).Icon;
  return <Icon size={size} className={className} />;
}

// আইকন বাছাইয়ের ড্রপডাউন: ক্লিকে খোলে, বাইরে ক্লিকে বন্ধ; নিচে যেকোনো আইকন পেস্ট করার ঘর
export function IconPicker({ b, onChange }: { b: SideBtn; onChange: (n: SideBtn) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h); document.addEventListener('touchstart', h);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('touchstart', h); };
  }, [open]);
  const cur = SIDE_ICONS[b.icon] || SIDE_ICONS.star;
  return (
    <div ref={ref} className="relative space-y-2">
      <button type="button" onClick={() => setOpen((o) => !o)} className="w-full flex items-center gap-2 bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white text-sm">
        <BtnIcon b={b} size={18} />
        <span className="flex-1 text-left">{b.custom ? 'নিজের আইকন' : cur.name}</span>
        <ChevronDown size={16} className={open ? 'rotate-180' : ''} />
      </button>
      {open && (
        <div className="absolute z-30 left-0 right-0 mt-1 max-h-72 overflow-y-auto bg-[#00201f] border border-white/15 rounded-xl p-2 shadow-2xl grid grid-cols-4 sm:grid-cols-6 gap-2">
          {Object.entries(SIDE_ICONS).map(([k, { name, Icon }]) => (
            <button key={k} type="button" onClick={() => { onChange({ ...b, icon: k, custom: '' }); setOpen(false); }}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[9px] text-white ${!b.custom && b.icon === k ? 'border-emerald-400 bg-emerald-500/10' : 'border-white/10 bg-black/30'}`}>
              <Icon size={18} className="text-amber-200" />{name}
            </button>
          ))}
        </div>
      )}
      <textarea value={b.custom || ''} rows={2} dir="ltr" onChange={(e) => onChange({ ...b, custom: e.target.value })}
        placeholder="অথবা অনলাইন থেকে যেকোনো আইকন এখানে পেস্ট করুন — ইমোজি 🕌, ছবির লিংক (https://…png) বা SVG কোড"
        className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white text-xs outline-none focus:border-emerald-400" />
      {b.custom ? <button type="button" onClick={() => onChange({ ...b, custom: '' })} className="text-[11px] text-red-300 underline">নিজের আইকন মুছে তালিকার আইকন ব্যবহার করুন</button> : null}
    </div>
  );
}
