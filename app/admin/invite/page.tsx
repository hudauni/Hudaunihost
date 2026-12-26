"use client";

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { MessageCircle, Save, Loader2, Link as LinkIcon, Smartphone, Copy } from 'lucide-react';
import AdminAlert from '@/components/AdminAlert';
import { DEFAULT_APP_LINK, DEMO_MESSAGE, fillInviteMessage } from '@/lib/invite';

import HudaSpinner from '@/components/HudaSpinner';
export default function AdminInvite() {
  const [message, setMessage] = useState('');
  const [whatsappLink, setWhatsappLink] = useState('');
  const [appLink, setAppLink] = useState(DEFAULT_APP_LINK);
  const [ttsUrl, setTtsUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'confirm' | 'info';
    title: string;
    message: string;
    onConfirm?: () => void;
  }>({ isOpen: false, type: 'success', title: '', message: '' });

  const showAlert = (type: 'success' | 'error' | 'confirm' | 'info', title: string, msg: string, onConfirm?: () => void) => {
    setAlertConfig({ isOpen: true, type, title, message: msg, onConfirm });
  };

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'invite'));
        if (snap.exists()) {
          const d = snap.data();
          setMessage(d.message || '');
          setWhatsappLink(d.whatsappLink || '');
          setAppLink(d.appLink || DEFAULT_APP_LINK);
          setTtsUrl(d.ttsUrl || '');
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const wl = whatsappLink.trim();
    const al = appLink.trim();

    if (wl && !/^https:\/\/(chat\.whatsapp\.com|wa\.me|api\.whatsapp\.com)\//i.test(wl)) {
      showAlert('error', 'লিংক ঠিক নয়', 'হোয়াটসঅ্যাপ গ্রুপের লিংক https://chat.whatsapp.com/ দিয়ে শুরু হতে হবে।');
      return;
    }
    if (al && !/^https:\/\//i.test(al)) {
      showAlert('error', 'লিংক ঠিক নয়', 'অ্যাপ ডাউনলোডের লিংক https:// দিয়ে শুরু হতে হবে।');
      return;
    }
    if (message.length > 3000) {
      showAlert('error', 'মেসেজ বড় হয়ে গেছে', 'মেসেজ ৩০০০ অক্ষরের মধ্যে রাখুন।');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'invite'), {
        message,
        whatsappLink: wl,
        appLink: al,
        ttsUrl: ttsUrl.trim(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
      showAlert('success', 'সফল হয়েছে', 'সেভ করা হয়েছে।');
    } catch (err) {
      console.error(err);
      showAlert('error', 'ব্যর্থ হয়েছে', 'সেভ করা সম্ভব হয়নি।');
    } finally {
      setSaving(false);
    }
  };

  const copyPreview = async () => {
    try {
      await navigator.clipboard.writeText(fillInviteMessage(message, whatsappLink, appLink));
      showAlert('info', 'কপি হয়েছে', 'মেসেজটি কপি হয়েছে।');
    } catch (e) {
      showAlert('error', 'কপি হয়নি', 'কপি করা যায়নি।');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <HudaSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 max-w-4xl">
      <AdminAlert
        {...alertConfig}
        onClose={() => setAlertConfig(prev => ({ ...prev, isOpen: false }))}
      />

      <div>
        <h2 className="text-2xl font-bold text-white mb-1 font-bengali">ইনভাইটেশন ও গ্রুপ</h2>
        <p className="text-white/40 text-xs">ইনভাইটেশন মেসেজ, হোয়াটসঅ্যাপ গ্রুপের লিংক ও অ্যাপ ডাউনলোডের লিংক</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white/[0.03] border border-white/10 rounded-lg p-6 backdrop-blur-xl shadow-2xl space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <LinkIcon size={16} className="text-emerald-500" /> হোয়াটসঅ্যাপ গ্রুপের লিংক
          </h3>
          <input
            type="url"
            placeholder="https://chat.whatsapp.com/..."
            value={whatsappLink}
            onChange={(e) => setWhatsappLink(e.target.value)}
            className="w-full bg-black/20 border border-white/10 rounded-md px-4 py-2.5 text-white text-xs focus:outline-none focus:border-emerald-500/50"
          />
          <p className="text-white/40 text-[11px] leading-relaxed">
            নতুন সদস্য &lsquo;জয়েন&rsquo; চাপলে এই লিংকে হোয়াটসঅ্যাপ খুলবে। লিংক খালি রাখলে হোয়াটসঅ্যাপ খুলবে না।
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-lg p-6 backdrop-blur-xl shadow-2xl space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Smartphone size={16} className="text-emerald-500" /> অ্যাপ ডাউনলোডের লিংক
          </h3>
          <input
            type="url"
            placeholder={DEFAULT_APP_LINK}
            value={appLink}
            onChange={(e) => setAppLink(e.target.value)}
            className="w-full bg-black/20 border border-white/10 rounded-md px-4 py-2.5 text-white text-xs focus:outline-none focus:border-emerald-500/50"
          />
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-lg p-6 backdrop-blur-xl shadow-2xl space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MessageCircle size={16} className="text-emerald-500" /> ইনভাইটেশন মেসেজ
            </h3>
            <button
              type="button"
              onClick={() => setMessage(DEMO_MESSAGE)}
              className="text-[11px] text-emerald-400 border border-emerald-500/30 rounded px-3 py-1 hover:bg-emerald-500/10"
            >
              নমুনা মেসেজ বসান
            </button>
          </div>
          <textarea
            rows={12}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="ইনভাইটেশন মেসেজ লিখুন…"
            className="w-full bg-black/20 border border-white/10 rounded-md px-4 py-3 text-white text-sm leading-relaxed focus:outline-none focus:border-emerald-500/50"
          />
          <p className="text-white/40 text-[11px] leading-relaxed">
            মেসেজের ভেতরে <code className="text-emerald-300">{'{WHATSAPP_LINK}'}</code> লিখলে সেখানে গ্রুপের লিংক,
            আর <code className="text-emerald-300">{'{APP_LINK}'}</code> লিখলে অ্যাপ ডাউনলোডের লিংক নিজে বসে যাবে।
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-lg p-6 backdrop-blur-xl shadow-2xl space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-white">প্রিভিউ (সদস্যরা যেমন পাঠাবে)</h3>
            <button
              type="button"
              onClick={copyPreview}
              className="text-[11px] text-emerald-400 border border-emerald-500/30 rounded px-3 py-1 hover:bg-emerald-500/10 flex items-center gap-1"
            >
              <Copy size={12} /> কপি
            </button>
          </div>
          <pre className="whitespace-pre-wrap break-words text-sm text-white/80 font-sans leading-relaxed bg-black/20 rounded-md p-4 border border-white/5 min-h-[80px]">
            {message ? fillInviteMessage(message, whatsappLink.trim(), appLink.trim()) : 'এখনো কোনো মেসেজ নেই।'}
          </pre>
        </div>

        <div>
          <label className="block text-sm font-bold text-white mb-1">অনুবাদ পড়ে শোনানোর ভয়েস লিংক (ঐচ্ছিক)</label>
          <input value={ttsUrl} onChange={(e) => setTtsUrl(e.target.value)} dir="ltr" placeholder="https://xxxx.workers.dev"
            className="w-full bg-black/30 border border-white/10 rounded-md p-3 text-white text-sm" />
          <p className="text-[11px] text-white/50 mt-1">Cloudflare Worker-এর লিংক। ফাঁকা রাখলে ফোনের নিজস্ব বাংলা ভয়েস চলবে।</p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-bold rounded-md px-6 py-3 flex items-center gap-2"
        >
          {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
          সেভ করুন
        </button>
      </form>
    </div>
  );
}
