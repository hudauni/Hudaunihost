// পুরো কুরআনে (১১৪ সূরা, ৬,২৩৬ আয়াত) লেখা দিয়ে খোঁজা।
// ডেটা: public/quran-search/ar.json (Tanzil simple-clean, অপরিবর্তিত) ও bn.json (রাওওয়াদ অনুবাদ, QuranEnc v1.1.2, অপরিবর্তিত)।
// ফাইল একবারই নামে, তারপর ব্রাউজারের ক্যাশে থাকে; খোঁজা পুরোটাই ফোনে/ব্রাউজারে হয়।

export type SearchHit = { s: number; a: number; snip: string; lang: 'ar' | 'bn' };

const BISMILLAH_CLEAN = 'بسم الله الرحمن الرحيم';

let arRaw: string[][] | null = null;
let bnRaw: string[][] | null = null;
let arNorm: string[][] | null = null;
let bnNorm: string[][] | null = null;
let loading: Promise<void> | null = null;

// আরবি: হরকত ও টান বাদ, আলিফের রূপ এক, ى→ي
export const normAr = (t: string) =>
  t
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, '')
    .replace(/[\u0671\u0622\u0623\u0625]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u06A9/g, '\u0643')
    .replace(/\u06CC/g, '\u064A')
    .replace(/\s+/g, ' ')
    .trim();

// বাংলা: ইউনিকোড এক রূপে আনা, অদৃশ্য অক্ষর ও ফুটনোট চিহ্ন বাদ, ছোট হাতের
export const normBn = (t: string) =>
  t
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\([০-৯0-9]+\)/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

async function getJson(url: string): Promise<string[][]> {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (!Array.isArray(j) || j.length !== 114) throw new Error('bad index');
  return j;
}

export function loadQuranIndex(): Promise<void> {
  if (arNorm && bnNorm) return Promise.resolve();
  if (loading) return loading;
  loading = (async () => {
    const [a, b] = await Promise.all([
      getJson('/quran-search/ar.json'),
      getJson('/quran-search/bn.json'),
    ]);
    arRaw = a;
    bnRaw = b;
    arNorm = a.map((arr, i) =>
      arr.map((v, j) => {
        let n = normAr(v);
        // Tanzil প্রতিটি সূরার ১ম আয়াতের আগে বিসমিল্লাহ জুড়ে রাখে (সূরা ১ ও ৯ ছাড়া); খোঁজায় সেটা বাদ
        if (j === 0 && i !== 0 && i !== 8 && n.startsWith(BISMILLAH_CLEAN)) n = n.slice(BISMILLAH_CLEAN.length).trim();
        return n;
      })
    );
    bnNorm = b.map((arr) => arr.map(normBn));
  })().catch((e) => {
    loading = null; // আবার চেষ্টা করা যাবে
    throw e;
  });
  return loading;
}

export const isIndexReady = () => !!(arNorm && bnNorm);

function snippet(raw: string, hitIdx: number, len: number): string {
  if (raw.length <= len) return raw;
  const start = Math.max(0, hitIdx - Math.floor(len / 3));
  return (start > 0 ? '…' : '') + raw.slice(start, start + len) + (start + len < raw.length ? '…' : '');
}

export function searchQuran(query: string, limit = 60): { hits: SearchHit[]; total: number; lang: 'ar' | 'bn' } | null {
  const q = query.trim();
  if (!q || !arNorm || !bnNorm || !arRaw || !bnRaw) return null;
  const isAr = /[\u0600-\u06FF]/.test(q);
  const nq = isAr ? normAr(q) : normBn(q);
  if (!nq) return { hits: [], total: 0, lang: isAr ? 'ar' : 'bn' };
  const tokens = nq.split(' ').filter(Boolean);
  const hay = isAr ? arNorm : bnNorm;
  const raw = isAr ? arRaw : bnRaw;

  // খুব ছোট শব্দ (৩ অক্ষর বা কম) অন্য শব্দের ভেতরে মিললে ফল ভরে যায়, তাই শুধু পুরো শব্দ মেলানো হয়
  const short = nq.replace(/ /g, '').length <= 3;
  const esc = nq.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordRe = short ? new RegExp('(^|[^\\p{L}\\p{M}])' + esc + '(?=$|[^\\p{L}\\p{M}])', 'u') : null;
  const has = (h: string, t: string) => (wordRe && t === nq ? wordRe.test(h) : h.includes(t));

  const phrase: SearchHit[] = [];
  const all: SearchHit[] = [];
  let total = 0;
  for (let i = 0; i < 114; i++) {
    for (let j = 0; j < hay[i].length; j++) {
      const h = hay[i][j];
      if (has(h, nq)) {
        total++;
        if (phrase.length < limit) phrase.push({ s: i + 1, a: j + 1, snip: snippet(raw[i][j], 0, 140), lang: isAr ? 'ar' : 'bn' });
      } else if (tokens.length > 1 && tokens.every((t) => has(h, t))) {
        total++;
        if (all.length < limit) all.push({ s: i + 1, a: j + 1, snip: snippet(raw[i][j], 0, 140), lang: isAr ? 'ar' : 'bn' });
      }
    }
  }
  return { hits: phrase.concat(all).slice(0, limit), total, lang: isAr ? 'ar' : 'bn' };
}
