"use client";
import { useEffect } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { applyTheme } from '@/lib/themeConfig';

// অ্যাডমিনের নির্বাচিত ফন্ট/লেখার রং সব ইউজারের অ্যাপে প্রয়োগ করে (আগে ফোনে সেভ করা মান, পরে সার্ভারের মান)
export default function ThemeApplier() {
  useEffect(() => {
    try { const c = localStorage.getItem('huda_theme'); applyTheme(c ? JSON.parse(c) : { font: 'notoserif', text: 'white' }); } catch {}
    getDoc(doc(db, 'settings', 'theme')).then((s) => {
      const d: any = s.exists() ? s.data() : {};
      const t = { font: d.font || 'notoserif', text: d.text || 'white' };
      applyTheme(t);
      try { localStorage.setItem('huda_theme', JSON.stringify(t)); } catch {}
    }).catch(() => {});
  }, []);
  return null;
}
