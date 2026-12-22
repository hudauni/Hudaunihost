"use client";
import React, { useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';

// ইন্টারনেট না থাকলে হোম পেজ যেমন আছে তেমনই (শেষ জমানো তথ্যসহ) দেখা যায়।
// কোনো বোতাম/লিংকে চাপলে সুন্দর একটি ডায়ালগ আসে এবং কয়েক সেকেন্ড পর নিজে মিলিয়ে যায়।
// যে অংশ অফলাইনেও চলে তাতে data-offline-ok লাগালে ডায়ালগ আসবে না।
export default function OfflineGuard() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const t1 = useRef<any>(null);
  const t2 = useRef<any>(null);

  useEffect(() => {
    const open = () => {
      clearTimeout(t1.current); clearTimeout(t2.current);
      setLeaving(false); setShow(true);
      t1.current = setTimeout(() => setLeaving(true), 3000);
      t2.current = setTimeout(() => { setShow(false); setLeaving(false); }, 3400);
    };
    const onClick = (e: MouseEvent) => {
      if (navigator.onLine) return;
      const el = e.target as HTMLElement | null;
      if (!el || !el.closest) return;
      if (el.closest('[data-offline-ok]') || el.closest('#huda-offline')) return;
      const a = el.closest('a[href]') as HTMLAnchorElement | null;
      const hit = el.closest('button, [role="button"], .btn3d') as HTMLElement | null;
      if (a) {
        const h = a.getAttribute('href') || '';
        if (h.startsWith('#') || h.startsWith('tel:') || h.startsWith('mailto:')) return;
      } else if (!hit) return;
      if (hit && hit.getAttribute('type') === 'submit') return;
      e.preventDefault();
      e.stopPropagation();
      open();
    };
    window.addEventListener('click', onClick, true);
    return () => { window.removeEventListener('click', onClick, true); clearTimeout(t1.current); clearTimeout(t2.current); };
  }, []);

  if (!show) return null;
  return (
    <div id="huda-offline" className="fixed inset-0 z-[9998] flex items-center justify-center p-6 pointer-events-none">
      <style>{`@keyframes hoIn{from{opacity:0;transform:translateY(14px) scale(.92)}to{opacity:1;transform:none}}@keyframes hoOut{to{opacity:0;transform:translateY(-10px) scale(.96)}}`}</style>
      <div
        className="pointer-events-auto max-w-[300px] w-full text-center rounded-3xl px-6 py-6 font-bengali"
        style={{
          background: 'linear-gradient(160deg, rgba(255,255,255,0.16), rgba(255,255,255,0.04) 45%, rgba(0,0,0,0.25)), rgba(0,34,34,0.82)',
          border: '1px solid rgba(252,211,77,0.55)',
          boxShadow: '0 18px 40px rgba(0,0,0,0.55), inset 0 2px 2px rgba(255,255,255,0.35), inset 0 -4px 8px rgba(0,0,0,0.35)',
          backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
          animation: leaving ? 'hoOut .4s ease forwards' : 'hoIn .35s cubic-bezier(.3,1.6,.5,1)',
        }}
      >
        <div className="mx-auto mb-3 w-14 h-14 rounded-full flex items-center justify-center" style={{ background: 'radial-gradient(circle, rgba(245,197,66,0.28), rgba(245,197,66,0.04) 70%)', border: '1px solid rgba(252,211,77,0.4)' }}>
          <WifiOff size={26} className="text-amber-200" />
        </div>
        <p className="text-amber-200 font-black text-[17px] leading-snug">ইন্টারনেট সংযোগ নেই</p>
        <p className="text-white/70 text-[13px] mt-1.5 leading-relaxed">সংযোগ চালু করে আবার চেষ্টা করুন।<br />সংযোগ এলে সব নিজেই চালু হবে।</p>
      </div>
    </div>
  );
}
