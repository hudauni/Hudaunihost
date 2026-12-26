import { computeDay, DEFAULT_ADJUST, devTz } from './prayer';

/** আরবি তারিখ শুরু হয় আগের দিনের মাগরিবে: 'YYYY-MM-DD' তারিখের শুরুর মুহূর্ত (বাংলাদেশ সময়) */
export function maghribStart(date: string, lat = 23.7104, lng = 90.4074): number {
  const [y, m, d] = date.split('-').map(Number);
  const prev = new Date(y, m - 1, d - 1, 12);
  const min = computeDay(prev, lat, lng, devTz(prev), DEFAULT_ADJUST).maghrib;
  return Date.UTC(y, m - 1, d - 1) + (min - devTz(prev) * 60) * 60000;
}

/** হিজরি তারিখ হিসাবের দিন: আজকের মাগরিব পার হলে পরের দিন */
export function islamicDay(now: Date, lat = 23.7104, lng = 90.4074): Date {
  const maghrib = computeDay(now, lat, lng, devTz(now), DEFAULT_ADJUST).maghrib;
  const d = new Date(now);
  if (now.getHours() * 60 + now.getMinutes() >= maghrib) d.setDate(d.getDate() + 1);
  return d;
}

// ---------- একাধিক কাউন্টডাউন (settings/countdown: items[] + slideSec; পুরোনো একক ডকও চলে) ----------
export type CdItem = { id: string; title: string; start: number; target: number; active: boolean; date?: string };
export type CdData = { items: CdItem[]; slideSec: number };

export function normalizeCd(d: any): CdData {
  if (!d) return { items: [], slideSec: 6 };
  let items: CdItem[] = [];
  if (Array.isArray(d.items)) items = d.items.filter((x: any) => x && x.title);
  else if (d.title) items = [{ id: 'legacy', title: d.title, start: d.start, target: d.target, active: d.active !== false, ...(d.date ? { date: d.date } : {}) }];
  return { items, slideSec: Number(d.slideSec) > 0 ? Number(d.slideSec) : 6 };
}
/** আসল লক্ষ্যসময় (ক্যালেন্ডার-তারিখ হলে ইউজারের এলাকার মাগরিব ধরে) */
export function cdTarget(it: CdItem, lat?: number, lng?: number): number {
  return it.date ? maghribStart(it.date, lat, lng) : it.target;
}
