"use client";
import { useEffect } from 'react';
import { isNativeApp, fsWrite, fsRead } from '@/lib/homeSnap';
import { capturePage, fetchAsset, hashStr } from '@/lib/pageCapture';
import { vaultKey, normPath, VAULT_DIR } from '@/lib/vaultKey';

// অফলাইন ভল্ট: যে পেজ নেটে খোলা হয় (বা অ্যাপ নিজে আগে থেকে খুলে দেখে) তার একটি কপি ফোনে জমে।
// নেট না থাকলে অ্যাপের অফলাইন পেজ সেগুলো দেখায়। সবটাই সাইট থেকে নিয়ন্ত্রিত — APK বদলাতে হয় না।
const SKIP = /^\/(admin|login|shirq|shirq-app|prayer|quran|my-courses\/player|courses\/payment|shop\/checkout|offline|notifications|membership\/(associate|syllabus)\/task|profile\/invite)(\/|$|\?)/;
const EXTRA = ['/services/', '/courses/', '/my-courses/', '/membership/', '/explore/', '/learn/', '/goals/', '/skills/', '/sadaka/', '/counseling/', '/live-class/', '/what-is-islam/', '/shop/', '/profile/', '/profile/sadaka-history/'];
const FRESH_MS = 12 * 3600 * 1000;
const MAX_PAGES = 45;

let assets: Record<string, string> | null = null;
async function loadAssets() {
  if (assets) return assets;
  const t = await fsRead(`${VAULT_DIR}/_assets.json`);
  try { assets = t ? JSON.parse(t) : {}; } catch { assets = {}; }
  return assets!;
}
const tsMap = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem('huda_vault_ts') || '{}'); } catch { return {}; } };
const setTs = (k: string) => { try { const m = tsMap(); m[k] = Date.now(); localStorage.setItem('huda_vault_ts', JSON.stringify(m)); } catch {} };

function ready(doc: Document): boolean {
  if (/404|not found/i.test(doc.title || '')) return false;
  const boot = doc.getElementById('huda-boot');
  if (boot && boot.style.display !== 'none') return false;
  if (Array.from(doc.querySelectorAll('.hl-st')).some((e) => !e.closest('#huda-boot'))) return false;
  return !!doc.body && doc.body.innerText.trim().length > 20;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function save(doc: Document, path: string) {
  const cap = capturePage(doc, location.origin);
  const A = await loadAssets();
  let dirty = false;
  await Promise.all(cap.paths.filter((p) => !(p in A)).map(async (p) => {
    const d = await fetchAsset(p, location.origin);
    A[p] = d || ''; if (d) dirty = true;   // না আনা গেলে খালি রেখে বারবার চেষ্টা এড়ানো
  }));
  if (dirty) await fsWrite(`${VAULT_DIR}/_assets.json`, JSON.stringify(A));
  const sig = hashStr(cap.css);
  if (localStorage.getItem('huda_vault_sig') !== sig) {
    await fsWrite(`${VAULT_DIR}/_common.json`, JSON.stringify({ v: 2, css: cap.css, htmlClass: cap.htmlClass, htmlStyle: cap.htmlStyle }));
    localStorage.setItem('huda_vault_sig', sig);
  }
  const key = vaultKey(path);
  await fsWrite(`${VAULT_DIR}/${key}.json`, JSON.stringify({ v: 2, ts: Date.now(), path: normPath(path), title: cap.title, bodyClass: cap.bodyClass, html: cap.html }));
  setTs(key);
}

function links(doc: Document): string[] {
  const out = new Set<string>();
  doc.querySelectorAll('a[href]').forEach((a) => {
    try {
      const u = new URL((a as HTMLAnchorElement).getAttribute('href') || '', doc.baseURI);
      if (u.origin !== location.origin || /logout/i.test(u.href)) return;
      const p = u.pathname + u.search;
      if (p === '/' || SKIP.test(p) || /\.(apk|pdf|zip|png|jpe?g|webp)$/i.test(u.pathname)) return;
      out.add(p);
    } catch {}
  });
  return [...out];
}

async function visit(path: string): Promise<string[]> {
  const f = document.createElement('iframe');
  f.setAttribute('data-nosnap', '1');
  f.style.cssText = 'position:fixed;left:-9999px;top:0;width:390px;height:800px;border:0;visibility:hidden';
  f.src = path;
  document.body.appendChild(f);
  let found: string[] = [];
  try {
    await new Promise<void>((res, rej) => { f.onload = () => res(); setTimeout(() => rej(new Error('load')), 25000); });
    const doc = f.contentDocument!;
    const want = normPath(path);
    let last = -1, same = 0;
    for (let i = 0; i < 28; i++) {
      await sleep(700);
      const cur = normPath(f.contentWindow!.location.pathname + f.contentWindow!.location.search);
      if (cur !== want && !(cur === want + '/' )) { if (i > 4) throw new Error('redirected'); continue; }
      if (!ready(doc)) continue;
      const len = doc.body.innerText.length;
      same = len === last ? same + 1 : 0; last = len;
      if (same >= 2) break;
    }
    if (!ready(doc)) throw new Error('not-ready');
    await sleep(600);
    await save(doc, path);
    found = links(doc);
  } catch {} finally { f.remove(); }
  return found;
}

async function sweep(seed: string[]) {
  const done = new Set<string>(); const q: [string, number][] = seed.map((p) => [p, 0]);
  let n = 0;
  while (q.length && n < MAX_PAGES) {
    if (!navigator.onLine) return;
    const [p, depth] = q.shift()!;
    const k = vaultKey(p);
    if (done.has(k)) continue; done.add(k);
    const fresh = Date.now() - (tsMap()[k] || 0) < FRESH_MS;
    let found: string[] = [];
    if (!fresh) { found = await visit(p); n++; await sleep(500); }
    if (depth < 1) found.forEach((x) => { if (!done.has(vaultKey(x))) q.push([x, depth + 1]); });
  }
}

export default function PageVault() {
  useEffect(() => {
    if (!isNativeApp() || window.top !== window) return;
    let stop = false; let lastPath = '';
    let timers: any[] = [];
    const tick = () => {
      if (stop || !navigator.onLine) return;
      const cur = location.pathname + location.search;
      if (cur === lastPath) return;
      lastPath = cur;
      timers.forEach(clearTimeout); timers = [];
      const p = normPath(cur);
      if (p === '/' || SKIP.test(p) && !/^\/notifications/.test(p)) return;
      if (/^\/(admin|login|shirq|shirq-app|prayer|quran|my-courses\/player|courses\/payment|shop\/checkout|offline)(\/|$|\?)/.test(p)) return;
      [4000, 11000].forEach((ms) => timers.push(setTimeout(() => { if (!stop && navigator.onLine && ready(document)) save(document, p).catch(() => {}); }, ms)));
    };
    const iv = setInterval(tick, 1000);
    // মেনুর সব পেজ আগে থেকে জমানো (দিনে একবার-দুবার)
    const pf = setTimeout(async () => {
      if (stop || !navigator.onLine || (location.pathname !== '/' && location.pathname !== '')) return;
      const last = Number(localStorage.getItem('huda_pf_ts') || 0);
      if (Date.now() - last < 6 * 3600 * 1000) return;
      const seed = new Set<string>(EXTRA);
      document.querySelectorAll('#huda-home-root a[href]').forEach((a) => { try { const u = new URL((a as HTMLAnchorElement).href); if (u.origin === location.origin) seed.add(u.pathname + u.search); } catch {} });
      const list = [...seed].filter((p) => p !== '/' && !SKIP.test(p) && !/logout/i.test(p));
      localStorage.setItem('huda_pf_ts', String(Date.now()));
      await sweep(list);
    }, 30000);
    return () => { stop = true; clearInterval(iv); clearTimeout(pf); timers.forEach(clearTimeout); };
  }, []);
  return null;
}
