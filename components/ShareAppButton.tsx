"use client";
import React, { useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { fillInviteMessage, DEFAULT_APP_LINK } from '@/lib/invite';
import { Share2 } from 'lucide-react';

// অ্যাপ শেয়ার: ইনভাইটেশন মেসেজ + অ্যাপ লিংক Android শেয়ার শিটে
export default function ShareAppButton() {
  const [msg, setMsg] = useState('');
  const share = async () => {
    let text = '';
    try {
      const s = await getDoc(doc(db, 'settings', 'invite'));
      const d: any = s.exists() ? s.data() : {};
      text = fillInviteMessage(d.message || '', d.whatsappLink || '', d.appLink || DEFAULT_APP_LINK);
    } catch {}
    if (!text) text = `হুদা ইউনিভার্সিটি অ্যাপ ডাউনলোড করুন: ${DEFAULT_APP_LINK}`;
    try {
      const cap = (window as any).Capacitor;
      const sp = cap?.Plugins?.Share;
      if (sp?.share) { await sp.share({ title: 'হুদা ইউনি', text, dialogTitle: 'অ্যাপ শেয়ার করুন' }); return; }
      if (navigator.share) { await navigator.share({ title: 'হুদা ইউনি', text }); return; }
      await navigator.clipboard.writeText(text); setMsg('মেসেজ কপি হয়েছে'); setTimeout(() => setMsg(''), 2500);
    } catch {}
  };
  return (
    <button onClick={share} className="btn3d w-full max-w-[320px] py-2.5 px-6 text-white rounded-full flex items-center justify-center gap-2 font-bold text-[13px] font-bengali">
      <Share2 size={16} /> {msg || 'অ্যাপটি শেয়ার করুন'}
    </button>
  );
}
