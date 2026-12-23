"use client";
import { useEffect } from 'react';
import { isNativeApp, writeSnapshot } from '@/lib/homeSnap';
import { getLoc } from '@/lib/loc';

// অ্যাপে হোম পেজের হুবহু ছবি (HTML+CSS+ছবি+ফন্ট) ফোনে জমিয়ে রাখে; নেট না থাকলে APK এটাই দেখায়।
// সাইটের ডিজাইন/তথ্য বদলালে পরেরবার নেট থাকা অবস্থায় নিজে নিজে নতুন করে জমে — APK বদলাতে হয় না।
const MAX_ASSET = 1_800_000;

function b64(buf: ArrayBuffer): string {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
const cache = new Map<string, Promise<string | null>>();
function toData(abs: string): Promise<string | null> {
  if (!cache.has(abs)) {
    cache.set(abs, (async () => {
      try {
        const r = await fetch(abs);
        if (!r.ok) return null;
        const buf = await r.arrayBuffer();
        if (buf.byteLength > MAX_ASSET) return null;
        const type = (r.headers.get('content-type') || 'application/octet-stream').split(';')[0];
        return `data:${type};base64,${b64(buf)}`;
      } catch { return null; }
    })());
  }
  return cache.get(abs)!;
}

async function inlineUrls(text: string, base: string, re: RegExp): Promise<string> {
  const found = new Set<string>();
  text.replace(re, (_m, _q, u) => { found.add(u); return _m; });
  const map = new Map<string, string>();
  await Promise.all([...found].map(async (u) => {
    if (u.startsWith('data:') || u.startsWith('#')) return;
    let abs: string;
    try { abs = new URL(u.replace(/&amp;/g, '&'), base).href; } catch { return; }
    if (!abs.startsWith(location.origin)) return;
    const d = await toData(abs);
    if (d) map.set(u, d);
  }));
  return text.replace(re, (m, q, u) => (map.has(u) ? `url(${q || ''}${map.get(u)}${q || ''})` : m));
}

async function capture(): Promise<string | null> {
  const root = document.getElementById('huda-home-root');
  if (!root) return null;
  const clone = root.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('script,iframe,video,#huda-boot,#huda-offline,noscript').forEach((e) => e.remove());
  // ডেস্কটপ অংশ বাদ
  clone.querySelectorAll('[class*="lg:flex"]').forEach((e) => e.remove());
  // ছবি ডাটা-ইউআরএল করা
  const imgs = Array.from(clone.querySelectorAll('img'));
  await Promise.all(imgs.map(async (im) => {
    const src = im.getAttribute('src') || '';
    if (!src || src.startsWith('data:')) return;
    try {
      const abs = new URL(src, location.href).href;
      if (!abs.startsWith(location.origin)) return;
      const d = await toData(abs);
      if (d) { im.setAttribute('src', d); im.removeAttribute('srcset'); im.removeAttribute('loading'); }
    } catch {}
  }));
  let html = clone.outerHTML;
  html = await inlineUrls(html, location.href, /url\((&quot;|"|')?([^)"'&\s]+)\1?\)/g);
  // সব স্টাইলশিট
  let css = '';
  for (const sh of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sh.cssRules).map((r) => r.cssText).join('\n');
      css += await inlineUrls(rules, sh.href || location.href, /url\((["']?)([^)"']+)\1\)/g) + '\n';
    } catch {}
  }
  const l = getLoc();
  let off = -1; try { const c = localStorage.getItem('huda_hijri_off'); if (c !== null) off = parseInt(c, 10); } catch {}
  return JSON.stringify({
    v: 1, ts: Date.now(), html, css,
    htmlClass: document.documentElement.className, htmlStyle: document.documentElement.getAttribute('style') || '',
    bodyClass: document.body.className,
    meta: { lat: l.lat, lng: l.lng, off },
  });
}

function note(msg: string) {
  try {
    const d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:14px;z-index:99999;background:rgba(0,34,34,.92);border:1px solid rgba(252,211,77,.6);color:#fde68a;border-radius:16px;padding:10px 14px;font-size:12px;text-align:center;font-family:sans-serif';
    document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
  } catch {}
}

export default function HomeSnapshot() {
  useEffect(() => {
    if (window.top !== window) return;
    if (!isNativeApp()) {
      try { if (/; wv\)/.test(navigator.userAgent) && !sessionStorage.getItem('huda_snap_n')) { sessionStorage.setItem('huda_snap_n', '1'); setTimeout(() => note('অফলাইন কপি: অ্যাপ চিনতে পারেনি'), 6000); } } catch {}
      return;
    }
    let stop = false, busy = false;
    const run = async () => {
      if (stop || busy || !navigator.onLine || document.visibilityState === 'hidden') return;
      busy = true;
      try {
        const json = await capture();
        if (!json || stop) return;
        // শুধু ঢুকতে-থাকা তথ্য (সময়/সেকেন্ড বাদে) বদলালে আবার লিখি
        let sig = 0; const stable = json.replace(/[0-9\u09E6-\u09EF.]+/g, '');
        for (let i = 0; i < stable.length; i += 7) sig = (sig * 31 + stable.charCodeAt(i)) | 0;
        const key = `${stable.length}:${sig}`;
        if (localStorage.getItem('huda_snap_sig') === key) return;
        await writeSnapshot(json);
        localStorage.setItem('huda_snap_sig', key);
        note('অফলাইন কপি সংরক্ষিত (' + Math.round(json.length / 1024) + ' KB)');
      } catch (e: any) { note('অফলাইন কপি সংরক্ষণ ব্যর্থ: ' + String((e && (e.message || e.errorMessage)) || e).slice(0, 80)); } finally { busy = false; }
    };
    const t1 = setTimeout(run, 5000);
    const t2 = setInterval(run, 120000);
    return () => { stop = true; clearTimeout(t1); clearInterval(t2); };
  }, []);
  return null;
}
