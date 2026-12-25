// বাংলা অনুবাদ আনার নিরাপদ ব্যবস্থা: আগে quran.com (বর্তমান), না পেলে alquran.cloud (বিকল্প)।
// সম্পূর্ণ অনুবাদ না পেলে null দেয় — যাতে ভুল/খালি অনুবাদ ক্যাশে সেভ না হয়।
const clean = (t: string) => (t || '').replace(/<sup[^>]*>.*?<\/sup>/gi, '').replace(/<\/?[^>]+(>|$)/g, '').trim();

async function getJson(url: string, ms = 9000): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

// সাইটের নিজস্ব ফাইল থেকে অনুবাদ (public/quran-translations/<key>/<সূরা>.json), QuranEnc-এর অপরিবর্তিত পাঠ
export const LOCAL_TRANSLATIONS: Record<string, string> = { rwwad: 'rwwad', zakaria: 'zakaria' };

async function fetchLocalTranslation(key: string, surahId: string | number, expected: number): Promise<string[] | null> {
  try {
    const j = await getJson(`/quran-translations/${key}/${surahId}.json`);
    if (Array.isArray(j) && j.length === expected && j.every((s: any) => typeof s === 'string' && s.trim())) return j;
  } catch {}
  return null;
}

export async function fetchBengaliTranslation(surahId: string | number, expected: number, translator: string = '163'): Promise<string[] | null> {
  if (LOCAL_TRANSLATIONS[translator]) return fetchLocalTranslation(LOCAL_TRANSLATIONS[translator], surahId, expected);
  // AlQuran.cloud-এর অতিরিক্ত অনুবাদ (id: alq:<edition>)
  if (translator.startsWith('alq:')) {
    const ed = translator.slice(4);
    try {
      const j = await getJson(`https://api.alquran.cloud/v1/surah/${surahId}/${ed}`);
      const a = j?.data?.ayahs || [];
      const out = a.map((x: any) => clean(x?.text || ''));
      if (out.length === expected && out.every((s: string) => s)) return out;
    } catch {}
    return null;
  }
  // ১) quran.com (আগের মতোই, translation 163)
  try {
    const j = await getJson(`https://api.quran.com/api/v4/verses/by_chapter/${surahId}?translations=163&per_page=300`);
    const v = j?.verses || [];
    const out = v.map((x: any) => clean(x?.translations?.[0]?.text || ''));
    if (out.length === expected && out.every((s: string) => s)) return out;
  } catch {}
  // ২) বিকল্প: alquran.cloud বাংলা সংস্করণ (মুহিউদ্দিন খান)
  for (const ed of ['bn.bengali', 'bn.hoque']) {
    try {
      const j = await getJson(`https://api.alquran.cloud/v1/surah/${surahId}/${ed}`);
      const a = j?.data?.ayahs || [];
      const out = a.map((x: any) => clean(x?.text || ''));
      if (out.length === expected && out.every((s: string) => s)) return out;
    } catch {}
  }
  // ৩) তৃতীয় বিকল্প: jsDelivr CDN-এর স্ট্যাটিক ফাইল (fawazahmed0/quran-api, মুহিউদ্দিন খান) — কোনো API-কী লাগে না
  try {
    const j = await getJson(`https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ben-muhiuddinkhan/${surahId}.json`);
    const arr = Array.isArray(j) ? j : (j?.chapter || j?.verses || []);
    const out = (arr as any[]).map((x) => clean(x?.text || ''));
    if (out.length === expected && out.every((t: string) => t)) return out;
  } catch {}
  return null;
}
