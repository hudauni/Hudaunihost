// কুরআনের বাড়তি সুবিধা: তাজউইদ, তাফসির, শব্দে শব্দে, আয়াত-সংখ্যা — অনলাইন রিডার ও অফলাইন পেজ দুই জায়গাতেই ব্যবহার হয়।

export const AYAH_COUNTS: number[] = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];

// ---------- তাজউইদ ----------
// ডেটা: AlQuran.cloud-এর quran-tajweed সংস্করণ। লেখায় চিহ্ন থাকে: [h:123[ٱ] বা [l[ل]
// রং কালো পটভূমিতে পড়ার উপযোগী করে নেওয়া।
export const TAJWEED: Record<string, { c: string; n: string }> = {
  h: { c: '#9ca3af', n: 'হামযাতুল ওয়াসল' },
  s: { c: '#9ca3af', n: 'নীরব বর্ণ' },
  l: { c: '#9ca3af', n: 'লাম শামসিয়্যাহ (নীরব)' },
  n: { c: '#60a5fa', n: 'মাদ্দ — স্বাভাবিক (২ হরকত)' },
  p: { c: '#818cf8', n: 'মাদ্দ — জায়িয (৪-৫ হরকত)' },
  m: { c: '#a78bfa', n: 'মাদ্দ — লাযিম (৬ হরকত)' },
  o: { c: '#38bdf8', n: 'মাদ্দ — ওয়াজিব (৪-৫ হরকত)' },
  q: { c: '#f87171', n: 'ক্বলক্বালাহ' },
  c: { c: '#e879f9', n: 'ইখফা শাফাওয়ী' },
  f: { c: '#c084fc', n: 'ইখফা' },
  w: { c: '#a3e635', n: 'ইদগাম শাফাওয়ী' },
  i: { c: '#22d3ee', n: 'ইকলাব' },
  a: { c: '#2dd4bf', n: 'ইদগাম বা-গুন্নাহ' },
  u: { c: '#4ade80', n: 'ইদগাম বিলা-গুন্নাহ' },
  d: { c: '#cbd5e1', n: 'ইদগাম মুতাজানিসাইন' },
  b: { c: '#cbd5e1', n: 'ইদগাম মুতাক্বারিবাইন' },
  g: { c: '#fb923c', n: 'গুন্নাহ' },
};
export type TjSeg = { t: string; k?: string };
export function parseTajweed(text: string): TjSeg[] {
  const out: TjSeg[] = []; const re = /\[([a-z])(?::\d+)?\[([^\]]*)\]/g; let last = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(text))) { if (m.index > last) out.push({ t: text.slice(last, m.index) }); out.push({ t: m[2], k: m[1] }); last = re.lastIndex; }
  if (last < text.length) out.push({ t: text.slice(last) });
  return out;
}
// প্রথম আয়াত থেকে বিসমিল্লাহ (প্রথম ৪ শব্দ) বাদ দেওয়া — সূরা ১ ও ৯ ছাড়া
export function stripBismillahSegs(segs: TjSeg[]): TjSeg[] {
  const plain = segs.map((s) => s.t).join('');
  const words = plain.split(' ');
  if (words.length < 5) return segs;
  let drop = words.slice(0, 4).join(' ').length + 1;
  const out: TjSeg[] = [];
  for (const s of segs) {
    if (drop <= 0) { out.push(s); continue; }
    if (s.t.length <= drop) { drop -= s.t.length; continue; }
    out.push({ t: s.t.slice(drop), k: s.k }); drop = 0;
  }
  return out;
}

// ---------- তাফসির (jsDelivr-এর স্ট্যাটিক ফাইল: spa5k/tafsir_api) ----------
export const TAFSIRS: { id: string; name: string; lang: 'bn' | 'en' | 'ar' }[] = [
  { id: 'bn-tafsir-ahsanul-bayaan', name: 'তাফসীর আহসানুল বায়ান', lang: 'bn' },
  { id: 'bn-tafsir-abu-bakr-zakaria', name: 'তাফসীর — ড. আবু বকর যাকারিয়া', lang: 'bn' },
  { id: 'bn-tafseer-ibn-e-kaseer', name: 'তাফসীর ইবনে কাসীর (বাংলা)', lang: 'bn' },
  { id: 'bn-tafisr-fathul-majid', name: 'ফাতহুল মাজীদ (বাংলা)', lang: 'bn' },
  { id: 'en-tafisr-ibn-kathir', name: 'Tafsir Ibn Kathir (English)', lang: 'en' },
  { id: 'ar-tafsir-muyassar', name: 'التفسير الميسر (আরবি)', lang: 'ar' },
];
export const TAFSIR_BASE = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir/';
const cleanHtml = (t: string) => (t || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
// ফাইলের গঠন যা-ই হোক, সবচেয়ে বড় লেখাটাই তাফসির
export function extractText(j: any): string {
  let best = '';
  const walk = (v: any) => {
    if (typeof v === 'string') { if (v.length > best.length) best = v; }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(j); return cleanHtml(best);
}
export function surahTafsirList(j: any, count: number): string[] {
  const arr: any[] = Array.isArray(j) ? j : (j && (j.ayahs || j.verses || j.tafsir || j.data)) || [];
  const out: string[] = new Array(count).fill('');
  if (!Array.isArray(arr)) return out;
  arr.forEach((it, idx) => {
    const n = Number(it && (it.ayah ?? it.verse ?? it.ayah_number ?? it.number ?? it.id)) || idx + 1;
    if (n >= 1 && n <= count) out[n - 1] = extractText(it);
  });
  return out;
}
const memTaf = new Map<string, Promise<string>>();
export function fetchTafsirAyah(ed: string, s: number, a: number): Promise<string> {
  const k = `${ed}/${s}/${a}`;
  if (!memTaf.has(k)) {
    memTaf.set(k, (async () => {
      const r = await fetch(`${TAFSIR_BASE}${ed}/${s}/${a}.json`);
      if (r.status === 404) return '';
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return extractText(await r.json());
    })().catch((e) => { memTaf.delete(k); throw e; }));
  }
  return memTaf.get(k)!;
}

// ---------- শব্দে শব্দে অর্থ (Quran.com ওপেন API) ----------
export type Word = { ar: string; bn: string; tr: string };
export async function fetchWbw(s: number): Promise<Word[][]> {
  const r = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${s}?words=true&language=bn&word_fields=text_uthmani&per_page=300`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  const vs: any[] = j.verses || [];
  if (!vs.length) throw new Error('empty');
  return vs.map((v) => (v.words || []).filter((w: any) => !w.char_type_name || w.char_type_name === 'word').map((w: any) => ({
    ar: w.text_uthmani || w.text || '', bn: (w.translation && w.translation.text) || '', tr: (w.transliteration && w.transliteration.text) || '',
  })));
}

// ---------- আরও অনুবাদ (AlQuran.cloud) ----------
export const ALQ_TRANSLATIONS: { id: string; name: string; credit: string }[] = [
  { id: 'alq:bn.bengali', name: 'মুহিউদ্দীন খান', credit: 'উৎস: AlQuran.cloud (bn.bengali)' },
  { id: 'alq:bn.hoque', name: 'জহুরুল হক', credit: 'উৎস: AlQuran.cloud (bn.hoque)' },
  { id: 'alq:en.sahih', name: 'English — Saheeh International', credit: 'Source: AlQuran.cloud (en.sahih)' },
  { id: 'alq:en.pickthall', name: 'English — Pickthall', credit: 'Source: AlQuran.cloud (en.pickthall)' },
];
