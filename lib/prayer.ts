// অফলাইন নামাজের সময় ক্যালকুলেশন (ইন্টারনেট/API ছাড়াই)
// পদ্ধতি: ফজর ১৮.৪°, ইশা ১৮°, আসর হানাফি; ৫টি তারিখের (মার্চ, জুলাই, ডিসেম্বর) প্রকাশিত ইসলামিক ফাউন্ডেশন-ভিত্তিক ঢাকার সময়ের সাথে মিলিয়ে সমন্বয় (±২ মিনিটের মধ্যে)।
// সমন্বয়গুলো অনুমানভিত্তিক — অফিসিয়াল সারণির সাথে ১-২ মিনিট ফারাক হতে পারে; অ্যাডমিন সেটিংসে "মিনিট সমন্বয়" দেওয়া যাবে।

export type Waqt = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'sunset' | 'maghrib' | 'isha';
export type DayTimes = Record<Waqt, number> & { sehri: number; ishraq: number; chasht: number };
export type Adjust = Partial<Record<Waqt | 'sehri', number>>;

export const DHAKA = { lat: 23.7104, lng: 90.4074 };

// ইসলামিক ফাউন্ডেশনের ঢাকা সারণির সাথে মিলাতে ডিফল্ট সমন্বয় (মিনিট)
export const DEFAULT_ADJUST: Adjust = { fajr: 4, sunrise: -1, dhuhr: 3, maghrib: 3, isha: 1, sehri: -3 };

// বিভাগীয় অফসেট (ঢাকার তুলনায়, মিনিট) — জাগো নিউজ/ইসলামিক ফাউন্ডেশন সারণি অনুযায়ী
export const DIVISIONS: { name: string; lat: number; lng: number; offset: number }[] = [
  { name: 'ঢাকা', lat: 23.7104, lng: 90.4074, offset: 0 },
  { name: 'চট্টগ্রাম', lat: 22.3569, lng: 91.7832, offset: -5 },
  { name: 'সিলেট', lat: 24.8949, lng: 91.8687, offset: -6 },
  { name: 'খুলনা', lat: 22.8456, lng: 89.5403, offset: 3 },
  { name: 'রাজশাহী', lat: 24.3745, lng: 88.6042, offset: 7 },
  { name: 'রংপুর', lat: 25.7439, lng: 89.2752, offset: 8 },
  { name: 'বরিশাল', lat: 22.701, lng: 90.3535, offset: 1 },
  { name: 'ময়মনসিংহ', lat: 24.7471, lng: 90.4203, offset: 0 },
];

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const fix = (x: number, m: number) => ((x % m) + m) % m;

function julian(y: number, m: number, d: number) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sunPos(jd: number) {
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * D, 360);
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g)), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = fix(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))), 360) / 15;
  const decl = deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L))));
  const eqt = q / 15 - RA;
  return { decl, eqt: ((eqt + 12) % 24 + 24) % 24 - 12 };
}

const tanD = (x: number) => Math.tan(rad(x));
const acosD = (x: number) => deg(Math.acos(Math.max(-1, Math.min(1, x))));

/** আজকের (স্থানীয়) তারিখের জন্য সময়, মিনিট-since-midnight (UTC+6 ধরে নয়, স্থানীয় টাইমজোন tz ঘণ্টায়) */
/** ফোনের টাইমজোন (ঘণ্টায়, ডিএসটিসহ) — বিদেশে থাকলেও সঠিক স্থানীয় সময় দেয় */
export const devTz = (d: Date) => -d.getTimezoneOffset() / 60;
export const ANGLES = { fajr: 18.4, isha: 18 };
export function computeDay(date: Date, lat: number, lng: number, tz = 6, adj: Adjust = DEFAULT_ADJUST, offsetMin = 0, angles = ANGLES): DayTimes {
  const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const noonPos = sunPos(jd + 0.5);
  const noon = 12 + tz - lng / 15 - noonPos.eqt; // ঘণ্টা
  const t = (angle: number, ccw: boolean, base: number) => {
    const p = sunPos(jd + base / 24);
    const h = acosD((-Math.sin(rad(angle)) - Math.sin(rad(lat)) * Math.sin(rad(p.decl))) / (Math.cos(rad(lat)) * Math.cos(rad(p.decl)))) / 15;
    return noon + (ccw ? -h : h);
  };
  const asrAngle = -deg(Math.atan(1 / (2 + tanD(Math.abs(lat - noonPos.decl))))); // হানাফি: ছায়া = ২×
  const dh = noon;
  const sunrise = t(0.833, true, 6);
  const sunset = t(0.833, false, 18);
  const fajrRaw = t(angles.fajr, true, 5);
  const ishaRaw = t(angles.isha, false, 19);
  const asrRaw = (() => {
    const p = sunPos(jd + 15 / 24);
    const a = deg(Math.atan(1 / (2 + Math.tan(rad(Math.abs(lat - p.decl))))));
    const h = acosD((Math.sin(rad(a)) - Math.sin(rad(lat)) * Math.sin(rad(p.decl))) / (Math.cos(rad(lat)) * Math.cos(rad(p.decl)))) / 15;
    return dh + h;
  })();
  void asrAngle;
  const m = (h: number, k: Waqt | 'sehri') => Math.round(h * 60) + (adj[k] || 0) + offsetMin;
  const fajr = m(fajrRaw, 'fajr');
  return {
    fajr,
    sehri: fajr + (adj.sehri ?? -3),
    sunrise: m(sunrise, 'sunrise'),
    ishraq: m(sunrise, 'sunrise') + 15,
    chasht: m(sunrise, 'sunrise') + 60,
    dhuhr: m(dh, 'dhuhr'),
    asr: m(asrRaw, 'asr'),
    sunset: m(sunset, 'sunset'),
    maghrib: m(sunset, 'maghrib'),
    isha: m(ishaRaw, 'isha'),
  };
}

/** নিকটতম বিভাগীয় অফসেট (অন্য কোনো লোকেশনের জন্য ঢাকার কোঅর্ডিনেট ধরে দ্রাঘিমা অনুযায়ী সামান্য সমন্বয়) */
export function divisionOffset(lat: number, lng: number) {
  let best = DIVISIONS[0], bd = 1e9;
  for (const d of DIVISIONS) {
    const dist = (d.lat - lat) ** 2 + (d.lng - lng) ** 2;
    if (dist < bd) { bd = dist; best = d; }
  }
  return best;
}

/** লোকেশন থেকে সরাসরি গণনা (নিজের কোঅর্ডিনেটে গণনা — আলাদা অফসেট লাগে না) */
export function timesFor(date: Date, lat: number, lng: number, adj: Adjust = DEFAULT_ADJUST) {
  return computeDay(date, lat, lng, devTz(date), adj, 0);
}

export const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export const bn = (n: number | string) => String(n).replace(/\d/g, (d) => BN_DIGITS[+d]);
export function fmt(min: number, with12 = true) {
  const mm = ((Math.round(min) % 1440) + 1440) % 1440;
  let h = Math.floor(mm / 60); const mi = mm % 60;
  if (with12) h = h % 12 === 0 ? 12 : h % 12;
  return `${bn(h)}:${bn(String(mi).padStart(2, '0'))}`;
}
export function ampmBn(min: number) {
  const h = Math.floor((((Math.round(min) % 1440) + 1440) % 1440) / 60);
  if (h < 4) return 'রাত'; if (h < 6) return 'ভোর'; if (h < 12) return 'সকাল'; if (h < 15) return 'দুপুর'; if (h < 17) return 'বিকাল'; if (h < 19) return 'সন্ধ্যা'; return 'রাত';
}

export const NAMES: Record<string, string> = {
  fajr: 'ফজর', sunrise: 'সূর্যোদয়', ishraq: 'ইশরাক', chasht: 'চাশত', dhuhr: 'যোহর', asr: 'আসর', maghrib: 'মাগরিব', isha: 'ইশা', sehri: 'সেহরি শেষ', sunset: 'সূর্যাস্ত',
};

/** নিষিদ্ধ সময় (কনফিগারযোগ্য — "সরকারি" নয়, প্রচলিত মত) */
export function forbiddenRanges(t: DayTimes, cfg = { sunrise: 15, zawalBefore: 6, sunsetBefore: 15 }) {
  return [
    { key: 'sunrise', name: 'সূর্যোদয়ের সময়', start: t.sunrise, end: t.sunrise + cfg.sunrise },
    { key: 'zawal', name: 'দ্বিপ্রহরের সময়', start: t.dhuhr - cfg.zawalBefore, end: t.dhuhr },
    { key: 'sunset', name: 'সূর্যাস্তের সময়', start: t.sunset - cfg.sunsetBefore, end: t.sunset },
  ];
}
