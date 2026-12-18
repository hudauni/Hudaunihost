"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { normalizePhone } from '@/lib/phone';

// APK-র নেটিভ প্লাগইন (ফোনের নম্বর এক ট্যাপে বাছাই)। ব্রাউজারে এটি ব্যবহার হবে না।
const PhoneHint: any = registerPlugin('PhoneHint');

const JOINED_KEY = (uid: string) => `huda_joined_${uid}`;

export default function JoinDialog() {
  const { user, userData, loading } = useAuth();
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [hinting, setHinting] = useState(false);
  const checkedFor = useRef<string>('');
  const lastPath = useRef<string>('');

  const isNative = typeof window !== 'undefined' && Capacitor.isNativePlatform();

  // হার্ডওয়্যার Back বোতামের জন্য: ডায়ালগ খোলা থাকলে অ্যাপ বন্ধ না হয়ে শুধু ডায়ালগ বন্ধ হবে
  useEffect(() => {
    (window as any).__hudaJoinOpen = open;
    return () => { (window as any).__hudaJoinOpen = false; };
  }, [open]);

  useEffect(() => {
    const onBack = () => setOpen(false);
    window.addEventListener('huda:join-back', onBack);
    return () => window.removeEventListener('huda:join-back', onBack);
  }, []);

  // জয়েন হয়েছে কি না যাচাই; না হলে ডায়ালগ খোলা
  const check = useCallback(async () => {
    if (!user || !userData) return;
    if (pathname?.startsWith('/admin') || pathname?.startsWith('/login')) return;

    try {
      if (localStorage.getItem(JOINED_KEY(user.uid)) === '1') return;
    } catch (e) {}

    try {
      const snap = await getDoc(doc(db, 'userPrivate', user.uid));
      if (snap.exists() && snap.data()?.joined === true) {
        try {
          localStorage.setItem(JOINED_KEY(user.uid), '1');
          const d = snap.data();
          localStorage.setItem('huda_profile', JSON.stringify({
            uid: user.uid,
            id: String(userData.associateId || localStorage.getItem('cached_associate_id') || ''),
            name: d.name || '',
            mobile: d.mobile || '',
          }));
        } catch (e) {}
        return;
      }
    } catch (e) {
      // ইন্টারনেট না থাকলে বা পড়া না গেলে ডায়ালগ দিয়ে আটকাবো না
      return;
    }

    setName((prev) => prev || userData.displayName || user.displayName || '');
    try {
      const draft = localStorage.getItem('huda_mobile_draft');
      if (draft) setMobile((prev) => prev || draft);
    } catch (e) {}
    setError('');
    setOpen(true);
  }, [user, userData, pathname]);

  // প্রথমবার লগইনের পরে, এবং হোম পেজে ফিরলে আবার (যতক্ষণ জয়েন না হয়)
  useEffect(() => {
    if (loading || !user || !userData) return;
    const first = checkedFor.current !== user.uid;
    const toHome = pathname === '/' && lastPath.current !== '/';
    lastPath.current = pathname || '';
    if (!first && !toHome) return;
    checkedFor.current = user.uid;
    check();
  }, [loading, user, userData, pathname, check]);

  const pickFromPhone = async () => {
    setError('');
    setHinting(true);
    try {
      const res = await PhoneHint.getPhoneNumber();
      if (res?.phone) {
        const n = normalizePhone(res.phone);
        setMobile(n.value);
      }
    } catch (e) {
      setError('ফোন থেকে নম্বর বাছা যায়নি। নিজে লিখে দিন।');
    } finally {
      setHinting(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');

    const nm = name.trim();
    if (nm.length < 2) { setError('আপনার নাম লিখুন।'); return; }
    if (nm.length > 80) { setError('নাম একটু ছোট করে লিখুন।'); return; }
    const ph = normalizePhone(mobile);
    if (!ph.ok) { setError(ph.error || 'সঠিক মোবাইল নম্বর লিখুন।'); return; }

    setSaving(true);
    try {
      const assocId = String(userData?.associateId || localStorage.getItem('cached_associate_id') || '');
      await setDoc(doc(db, 'userPrivate', user.uid), {
        uid: user.uid,
        name: nm,
        mobile: ph.value,
        email: user.email || '',
        associateId: assocId,
        joined: true,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });

      try {
        localStorage.setItem(JOINED_KEY(user.uid), '1');
        localStorage.setItem('huda_profile', JSON.stringify({ uid: user.uid, id: assocId, name: nm, mobile: ph.value }));
        localStorage.removeItem('huda_mobile_draft');
      } catch (err) {}

      // WhatsApp গ্রুপের লিংক (অ্যাডমিন থেকে বসানো)
      let link = '';
      try {
        const s = await getDoc(doc(db, 'settings', 'invite'));
        link = String(s.exists() ? (s.data()?.whatsappLink || '') : '').trim();
      } catch (err) {}

      setOpen(false);

      if (/^https:\/\/(chat\.whatsapp\.com|wa\.me|api\.whatsapp\.com)\//i.test(link)) {
        // WhatsApp অ্যাপ খুলবে; সেখানে "Join" বোতাম ব্যবহারকারীকেই চাপতে হবে
        setTimeout(() => {
          if (Capacitor.isNativePlatform()) {
            window.location.href = link;
          } else {
            window.open(link, '_blank', 'noopener');
          }
        }, 250);
      }
    } catch (err) {
      console.error('Join save error:', err);
      setError('সেভ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-5 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="হুদা ইউনির সাথে যুক্ত হোন"
    >
      <form
        onSubmit={handleJoin}
        className="w-full max-w-sm rounded-2xl border border-emerald-500/30 bg-[#012626] p-6 shadow-2xl"
      >
        <h2 className="text-center text-xl font-bold text-white font-bengali">
          হুদা ইউনির সাথে যুক্ত হোন
        </h2>
        <p className="mt-2 text-center text-xs leading-relaxed text-white/60">
          আপনার নাম ও মোবাইল নম্বর দিন। &lsquo;জয়েন&rsquo; চাপলে হোয়াটসঅ্যাপ গ্রুপে যুক্ত হওয়ার পাতা খুলবে।
          সেখানে &lsquo;Join group&rsquo; বোতামটি আপনাকেই চাপতে হবে।
        </p>

        <label className="mt-5 block text-xs font-semibold text-white/70">আপনার নাম</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoComplete="name"
          placeholder="পুরো নাম"
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-sm text-white placeholder-white/30 focus:border-emerald-500/60 focus:outline-none"
        />

        <label className="mt-4 block text-xs font-semibold text-white/70">মোবাইল নম্বর</label>
        <input
          type="tel"
          inputMode="tel"
          value={mobile}
          onChange={(e) => {
            setMobile(e.target.value);
            try { localStorage.setItem('huda_mobile_draft', e.target.value); } catch (err) {}
          }}
          autoComplete="tel"
          placeholder="01XXXXXXXXX (বিদেশি হলে +দেশের কোডসহ)"
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-sm text-white placeholder-white/30 focus:border-emerald-500/60 focus:outline-none"
        />

        {isNative && (
          <button
            type="button"
            onClick={pickFromPhone}
            disabled={hinting}
            className="mt-2 w-full rounded-lg border border-emerald-500/40 px-4 py-2.5 text-xs font-semibold text-emerald-300 active:scale-[0.99] disabled:opacity-50"
          >
            {hinting ? 'খোঁজা হচ্ছে…' : 'ফোনের নম্বর বাছুন'}
          </button>
        )}

        {error && <p className="mt-3 text-xs text-red-300">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="mt-5 w-full rounded-lg bg-emerald-500 px-4 py-3 text-sm font-bold text-[#012626] active:scale-[0.99] disabled:opacity-60"
        >
          {saving ? 'অপেক্ষা করুন…' : 'জয়েন'}
        </button>
      </form>
    </div>
  );
}
