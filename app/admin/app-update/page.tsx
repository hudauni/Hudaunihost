"use client";
import React, { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Smartphone, Save, Loader2 } from 'lucide-react';

export default function AdminAppUpdate() {
  const [latest, setLatest] = useState(0);
  const [message, setMessage] = useState('অ্যাপের নতুন সংস্করণ এসেছে। দয়া করে আপডেট করুন।');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getDoc(doc(db, 'settings', 'app')).then((s) => {
      if (s.exists()) { const d: any = s.data(); setLatest(Number(d.latestBuild) || 0); if (d.message) setMessage(d.message); }
    }).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true); setMsg('');
    try {
      await setDoc(doc(db, 'settings', 'app'), { latestBuild: latest, message, updatedAt: serverTimestamp() }, { merge: true });
      setMsg('সেভ হয়েছে ✓');
    } catch { setMsg('সেভ হয়নি — ইন্টারনেট/অনুমতি দেখুন'); }
    setSaving(false);
  };
  if (loading) return <div className="p-10 text-white"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="p-6 max-w-2xl text-white font-bengali space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Smartphone /> অ্যাপ (APK) আপডেট নোটিশ</h1>
      <section className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 text-sm">
        <p className="text-white/70 leading-relaxed">নতুন APK বানিয়ে সাইটে আপলোড করার পর এখানে <b>সর্বশেষ বিল্ড নম্বর</b> দিন। যাদের অ্যাপের বিল্ড নম্বর এর চেয়ে ছোট, তারা অ্যাপ খুললে "নতুন সংস্করণ" নোটিশ দেখবে এবং ডাউনলোড পাতায় যেতে পারবে। বর্তমান APK-র (v৩.০) বিল্ড নম্বর <b>৩</b>; পরেরটা ৪, তার পরেরটা ৫… এভাবে বাড়বে।</p>
        <label className="block">সর্বশেষ বিল্ড নম্বর (০ = নোটিশ বন্ধ)
          <input type="number" min={0} value={latest} onChange={(e) => setLatest(parseInt(e.target.value || '0', 10) || 0)} className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg p-2" />
        </label>
        <label className="block">নোটিশের লেখা
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg p-2" />
        </label>
      </section>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 bg-emerald-600 rounded-xl font-bold flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} সেভ করুন</button>
        {msg && <span className="text-sm text-emerald-300">{msg}</span>}
      </div>
    </div>
  );
}
