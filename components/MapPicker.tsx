"use client";
import React, { useEffect, useRef, useState } from 'react';
import { X, Search, LocateFixed, Loader2, Check } from 'lucide-react';
import type { Loc } from '@/lib/loc';

// বিনামূল্যের ম্যাপ (OpenStreetMap + Leaflet) — গুগল ম্যাপের জন্য বিল/কার্ড লাগে, তাই এটি
const LJS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
const LCSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';

function loadLeaflet(): Promise<any> {
  const w = window as any;
  if (w.L) return Promise.resolve(w.L);
  return new Promise((res, rej) => {
    if (!document.querySelector('link[data-leaflet]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = LCSS; l.setAttribute('data-leaflet', '1'); document.head.appendChild(l);
    }
    const s = document.createElement('script'); s.src = LJS; s.onload = () => res(w.L); s.onerror = () => rej(new Error('leaflet')); document.head.appendChild(s);
  });
}

async function reverseName(lat: number, lng: number): Promise<string> {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=bn&lat=${lat}&lon=${lng}`);
    const j = await r.json();
    const a = j.address || {};
    return a.city || a.town || a.village || a.suburb || a.county || a.state_district || a.state || (j.display_name || '').split(',')[0] || '';
  } catch { return ''; }
}

export default function MapPicker({ initial, onPick, onClose }: { initial: Loc; onPick: (l: Loc) => void; onClose: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markRef = useRef<any>(null);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState('');
  const [loading, setLoading] = useState(true);

  const choose = async (lat: number, lng: number) => {
    const L = (window as any).L;
    if (lat < -66 || lat > 66) { setErr('এই স্থানের (মেরু-অঞ্চল) নামাজের সময় নির্ভুল হিসাব করা যায় না — ৬৬° অক্ষাংশের মধ্যে বাছুন।'); return; }
    setErr('');
    if (markRef.current) markRef.current.setLatLng([lat, lng]);
    else if (L && mapRef.current) {
      markRef.current = L.marker([lat, lng], { draggable: true, icon: L.divIcon({ className: '', html: '<div style="font-size:34px;line-height:34px;margin-left:-12px;margin-top:-34px;filter:drop-shadow(0 2px 2px #0008)">📍</div>', iconSize: [0, 0] }) }).addTo(mapRef.current);
      markRef.current.on('dragend', () => { const p = markRef.current.getLatLng(); choose(p.lat, p.lng); });
    }
    const name = (await reverseName(lat, lng)) || 'আমার নির্ধারিত স্থান';
    const l: Loc = { lat: Math.round(lat * 10000) / 10000, lng: Math.round(lng * 10000) / 10000, name };
    onPick(l); // অটো সেভ
    setSaved(name);
  };

  useEffect(() => {
    let dead = false;
    loadLeaflet().then((L) => {
      if (dead || !el.current) return;
      const m = L.map(el.current, { zoomControl: true }).setView([initial.lat, initial.lng], 9);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(m);
      mapRef.current = m;
      m.on('click', (e: any) => choose(e.latlng.lat, e.latlng.lng));
      const L2 = L; markRef.current = L2.marker([initial.lat, initial.lng], { draggable: true, icon: L2.divIcon({ className: '', html: '<div style="font-size:34px;line-height:34px;margin-left:-12px;margin-top:-34px">📍</div>', iconSize: [0, 0] }) }).addTo(m);
      markRef.current.on('dragend', () => { const p = markRef.current.getLatLng(); choose(p.lat, p.lng); });
      setTimeout(() => m.invalidateSize(), 300);
      setLoading(false);
    }).catch(() => { setErr('ম্যাপ লোড হয়নি — ইন্টারনেট দেখুন'); setLoading(false); });
    return () => { dead = true; try { mapRef.current?.remove(); } catch {} mapRef.current = null; markRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const search = async () => {
    if (!q.trim()) return;
    setBusy(true); setErr('');
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=bn&q=${encodeURIComponent(q.trim())}`);
      const j = await r.json();
      if (!j.length) setErr('স্থান পাওয়া যায়নি — অন্যভাবে লিখে দেখুন');
      else { const lat = parseFloat(j[0].lat), lng = parseFloat(j[0].lon); mapRef.current?.setView([lat, lng], 11); await choose(lat, lng); }
    } catch { setErr('খোঁজা যায়নি — ইন্টারনেট দেখুন'); }
    setBusy(false);
  };

  const here = () => {
    if (!navigator.geolocation) { setErr('এই ডিভাইসে লোকেশন সাপোর্ট নেই'); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { mapRef.current?.setView([p.coords.latitude, p.coords.longitude], 12); choose(p.coords.latitude, p.coords.longitude).finally(() => setBusy(false)); },
      () => { setBusy(false); setErr('লোকেশন পাওয়া যায়নি — অনুমতি দিন'); }, { timeout: 15000 });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#001a1a] flex flex-col font-bengali">
      <div className="flex items-center gap-2 p-2 bg-black/50">
        <button onClick={onClose} className="p-2 text-white"><X /></button>
        <p className="text-white font-bold flex-1 text-sm">ম্যাপ থেকে আপনার স্থান বাছুন</p>
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-bold flex items-center gap-1"><Check size={14} /> সম্পন্ন</button>
      </div>
      <div className="flex gap-2 p-2 bg-black/30">
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} placeholder="শহর/এলাকার নাম লিখে খুঁজুন" className="flex-1 bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
        <button onClick={search} className="px-3 rounded-lg bg-white/10 text-white">{busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}</button>
        <button onClick={here} className="px-3 rounded-lg bg-white/10 text-cyan-300" title="আমার অবস্থান"><LocateFixed size={16} /></button>
      </div>
      <div className="relative flex-1">
        <div ref={el} className="absolute inset-0" />
        {loading && <div className="absolute inset-0 flex items-center justify-center text-white"><Loader2 className="animate-spin" /></div>}
      </div>
      <div className="p-2 bg-black/60 text-center text-xs min-h-[34px]">
        {err ? <span className="text-red-300">{err}</span> : saved ? <span className="text-emerald-300">✓ সংরক্ষিত: {saved}</span> : <span className="text-white/60">ম্যাপে চাপ দিন বা পিনটি টেনে সরান — নিজে থেকেই সেভ হবে।</span>}
      </div>
    </div>
  );
}
