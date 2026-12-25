"use client";
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import HudaSpinner from '@/components/HudaSpinner';
import { isNativeApp, fsWrite } from '@/lib/homeSnap';

type Props = { mode: 'student' | 'teacher'; tab?: 'quiz' | 'report'; title: string; embedded?: boolean };
type Profile = { id: string; mobile: string; name: string };

// শির্ক ডিটেক্টর/রিপোর্ট/শিক্ষক প্যানেল মূল সাইটের ভেতরেই চলে।
// আলাদা লগইন নেই: পরিচয় (আইডি, মোবাইল, নাম) আসে ইউজারের প্রোফাইল থেকে;
// শিক্ষকের ক্ষেত্রে অ্যাডমিন লগইনের টোকেন যাচাই হয়।
export default function ShirqFrame({ mode, tab = 'quiz', title, embedded = false }: Props) {
  const { user, userData, userCollection, loading } = useAuth();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [problem, setProblem] = useState('');
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // পরিচয় সংগ্রহ (ছাত্র)
  useEffect(() => {
    if (mode !== 'student' || loading || !user || !userData) return;
    let dead = false;
    (async () => {
      let id = String(userData.associateId || '');
      try { if (!id) id = localStorage.getItem('cached_associate_id') || ''; } catch {}
      let name = '', mobile = '';
      try {
        const sn = await getDoc(doc(db, 'userPrivate', user.uid));
        if (sn.exists()) { const d: any = sn.data(); name = d.name || ''; mobile = d.mobile || ''; if (!id) id = String(d.associateId || ''); }
      } catch {
        try { const p = JSON.parse(localStorage.getItem('huda_profile') || 'null'); if (p) { name = p.name || ''; mobile = p.mobile || ''; if (!id) id = String(p.id || ''); } } catch {}
      }
      if (dead) return;
      if (!id || !mobile) { setProblem('আপনার প্রোফাইলে অ্যাসোসিয়েট আইডি বা মোবাইল নম্বর এখনো সংরক্ষিত নেই। হোমে গিয়ে জয়েন সম্পন্ন করুন।'); return; }
      setProfile({ id, mobile, name: name || userData.displayName || user.displayName || '' });
    })();
    return () => { dead = true; };
  }, [mode, loading, user, userData]);

  const send = useCallback(async () => {
    const w = frameRef.current?.contentWindow;
    if (!w) return;
    let token = '';
    if (mode === 'teacher' && user) { try { token = await user.getIdToken(); } catch {} }
    const fontLinks = Array.from(document.querySelectorAll('link[id^="gf-"]')).map((l) => (l as HTMLLinkElement).href);
    const cs = getComputedStyle(document.body);
    const appText = getComputedStyle(document.documentElement).getPropertyValue('--app-text').trim();
    w.postMessage({
      huda: 1, type: 'init', mode, tab, profile, token,
      fontLinks, fontFamily: cs.fontFamily, textColor: appText || '',
    }, window.location.origin);
  }, [mode, tab, profile, user]);

  // ভেতরের পেজ প্রস্তুত হলে পরিচয় পাঠানো
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data && e.data.huda && e.data.type === 'ready') setReady(true);
      if (e.data && e.data.huda && e.data.type === 'share' && typeof e.data.text === 'string') {
        const text: string = e.data.text;
        (async () => {
          try {
            const sp = (window as any).Capacitor?.Plugins?.Share;
            if (sp?.share) { await sp.share({ title: 'হুদা ইউনি', text, dialogTitle: 'ইনভাইটেশন শেয়ার করুন' }); return; }
            if (navigator.share) { await navigator.share({ title: 'হুদা ইউনি', text }); return; }
          } catch (err: any) { if (err && (err.name === 'AbortError' || /cancel/i.test(String(err.message || err)))) return; }
          try { await navigator.clipboard.writeText(text); alert('মেসেজ কপি হয়েছে। এবার হোয়াটসঅ্যাপে পেস্ট করে পাঠান।'); }
          catch { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank'); }
        })();
        return;
      }
      if (e.data && e.data.huda && e.data.type === 'state' && e.data.S && isNativeApp()) {
        // রিপোর্টের সর্বশেষ অবস্থা ফোনে রাখা: নেট ছাড়া অ্যাপের অফলাইন পেজ থেকে রিপোর্ট লেখা যাবে
        const S = e.data.S; clearTimeout((onMsg as any).t);
        (onMsg as any).t = setTimeout(() => { fsWrite('huda_shirq/state.json', JSON.stringify({ ts: Date.now(), S })).catch(() => {}); }, 800);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const canSend = mode === 'teacher' ? !!user && userCollection === 'admins' : !!profile;
  useEffect(() => { if (ready && canSend) send(); }, [ready, canSend, send]);

  // টোকেন সতেজ রাখা (শিক্ষক প্যানেল অনেকক্ষণ খোলা থাকলে)
  useEffect(() => {
    if (!ready || !canSend || mode !== 'teacher') return;
    const t = setInterval(send, 10 * 60 * 1000);
    return () => clearInterval(t);
  }, [ready, canSend, mode, send]);

  const blocked = mode === 'teacher' && !loading && user && userCollection !== 'admins'
    ? 'এই পেজ শুধু অ্যাডমিন/শিক্ষকের জন্য।' : '';
  const msg = blocked || problem;

  const body = msg ? (
    <div className="p-6 text-center text-white font-bengali">
      <p className="mb-4 text-amber-100">{msg}</p>
      {mode === 'student' && <Link href="/" className="btn3d inline-block px-6 py-2.5 rounded-full text-amber-200 font-bold">হোমে যান</Link>}
    </div>
  ) : (
    <>
      {(!loaded || !canSend) && <div className="absolute inset-0 flex items-center justify-center pointer-events-none"><HudaSpinner /></div>}
      <iframe
        ref={frameRef}
        src="/shirq-core/?embed=1"
        title={title}
        allow="clipboard-write; web-share"
        onLoad={() => setLoaded(true)}
        className="absolute inset-0 w-full h-full border-0 bg-transparent"
        style={{ opacity: loaded ? 1 : 0, transition: 'opacity .25s' }}
      />
    </>
  );

  if (embedded) {
    return <div className="relative w-full" style={{ height: '100vh' }}>{body}</div>;
  }

  return (
    <div className="fixed inset-0 z-0 flex flex-col bg-gradient-to-b from-[#003a3a] via-[#002b2b] to-[#001a1a]">
      <div className="shrink-0 h-14 flex items-center gap-2 px-3 border-b border-amber-200/20 bg-black/20">
        <Link href="/" className="btn3d w-9 h-9 rounded-full flex items-center justify-center" aria-label="হোম"><ChevronLeft size={20} className="text-amber-200" /></Link>
        <h1 className="text-[16px] font-bold text-amber-200 font-bengali">{title}</h1>
      </div>
      <div className="relative flex-1 min-h-0">{body}</div>
    </div>
  );
}
