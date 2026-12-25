"use client";
import { useEffect } from 'react';
import { isNativeApp, fsWrite, fsRead } from '@/lib/homeSnap';
import { BENGALI_SURAH_NAMES } from '@/lib/surahNames';

// অফলাইন প্যাক: (১) পুরো কুরআন (আরবি + বাংলা অনুবাদ) (২) রিপোর্ট ফর্মের পেজ — ফোনের ফাইলে জমে।
// একবারই নামে (কুরআন ~৬ MB); তারপর নেট ছাড়াই অ্যাপের অফলাইন পেজ থেকে পড়া যায়।
const QV = '2';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson(url: string, ms = 30000): Promise<any> {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
}

async function quranPack() {
  if (localStorage.getItem('huda_qpack') === QV) return;
  const ar = await getJson('/quran-search/ar.json');
  if (!Array.isArray(ar) || ar.length !== 114) throw new Error('ar');
  const tr: Record<string, string[][]> = { zakaria: [], rwwad: [] };
  for (const name of ['zakaria', 'rwwad']) {
    const out: string[][] = new Array(114);
    let next = 1;
    const worker = async () => { while (next <= 114) { const i = next++; out[i - 1] = await getJson(`/quran-translations/${name}/${i}.json`); } };
    await Promise.all([worker(), worker(), worker(), worker()]);
    tr[name] = out;
  }
  // তাশকীলসহ উসমানী লেখা পাওয়া গেলে সেটাই (না পেলে সাধারণ লেখা)
  let uth: any = null, names: any[] = [];
  try {
    const j = await getJson('https://api.alquran.cloud/v1/quran/quran-uthmani', 60000);
    const sur = j?.data?.surahs;
    if (Array.isArray(sur) && sur.length === 114) {
      names = sur.map((s: any) => ({ a: s.name, e: s.englishName, t: s.revelationType }));
      uth = sur.map((s: any) => s.ayahs.map((a: any) => a.text));
    }
  } catch {}
  const meta = { v: 2, bn: BENGALI_SURAH_NAMES, names, counts: ar.map((x: any[]) => x.length) };
  await fsWrite('huda_quran/meta.json', JSON.stringify(meta));
  await fsWrite('huda_quran/ar.json', JSON.stringify(ar));
  if (uth) await fsWrite('huda_quran/uth.json', JSON.stringify(uth));
  await fsWrite('huda_quran/tr_zakaria.json', JSON.stringify(tr.zakaria));
  await fsWrite('huda_quran/tr_rwwad.json', JSON.stringify(tr.rwwad));
  localStorage.setItem('huda_qpack', QV);
}

// অতিরিক্ত অনুবাদ ও তাজউইদ রঙ (আলাদা পতাকা — মূল প্যাক আবার নামে না)
const XV = '1';
async function quranExtras() {
  if (localStorage.getItem('huda_qx') === XV) return;
  let okAll = true;
  for (const ed of ['bn.bengali', 'bn.hoque', 'en.sahih']) {
    try {
      const j = await getJson(`https://api.alquran.cloud/v1/quran/${ed}`, 90000);
      const sur = j?.data?.surahs;
      if (!Array.isArray(sur) || sur.length !== 114) throw new Error(ed);
      await fsWrite(`huda_quran/trx_${ed}.json`, JSON.stringify(sur.map((x: any) => x.ayahs.map((a: any) => String(a.text || '')))));
    } catch { okAll = false; }
    await sleep(1500);
  }
  try {
    const j = await getJson('https://api.alquran.cloud/v1/quran/quran-tajweed', 120000);
    const sur = j?.data?.surahs;
    if (!Array.isArray(sur) || sur.length !== 114) throw new Error('taj');
    await fsWrite('huda_quran/taj.json', JSON.stringify(sur.map((x: any) => x.ayahs.map((a: any) => String(a.text || '')))));
  } catch { okAll = false; }
  if (okAll) localStorage.setItem('huda_qx', XV);
}

async function shirqCore() {
  const r = await fetch('/shirq-core/index.html', { cache: 'no-cache' });
  if (!r.ok) return;
  const t = await r.text();
  const sig = String(t.length);
  if (localStorage.getItem('huda_shirq_core') === sig) return;
  await fsWrite('huda_shirq/core.html', t);
  localStorage.setItem('huda_shirq_core', sig);
}

export default function OfflinePack() {
  useEffect(() => {
    if (!isNativeApp() || window.top !== window) return;
    let stop = false;
    const t = setTimeout(async () => {
      if (stop || !navigator.onLine) return;
      try { await shirqCore(); } catch {}
      await sleep(3000);
      if (stop || !navigator.onLine) return;
      try { await quranPack(); } catch {}
      await sleep(3000);
      if (stop || !navigator.onLine) return;
      try { await quranExtras(); } catch {}
    }, 20000);
    return () => { stop = true; clearTimeout(t); };
  }, []);
  return null;
}
