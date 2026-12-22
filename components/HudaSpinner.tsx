import React from 'react';

// সব পাতার "লোড হচ্ছে" চিহ্ন — শুরুর পর্দার (layout.tsx) মতোই সোনালি ঘূর্ণি + Huda Uni লেখা
export default function HudaSpinner({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      <div className="w-12 h-12 rounded-full border-4 border-white/10 border-t-[#f1d78a] animate-spin mb-3" />
      <span className="text-[17px] font-bold italic text-white/90" style={{ fontFamily: 'serif' }}>Huda <span className="text-cyan-400">Uni</span></span>
      <span className="text-[12px] text-white/50 mt-0.5 font-bengali">লোড হচ্ছে…</span>
    </div>
  );
}
