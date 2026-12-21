import { bn } from './prayer';

const BN_MONTHS = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'];
const HJ_MONTHS_BN = ['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'];
const HJ_MONTHS_EN = ['Muharram', 'Safar', "Rabi' al-awwal", "Rabi' al-thani", 'Jumada al-awwal', 'Jumada al-thani', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah'];
const HJ_MONTHS_AR = ['مُحَرَّم', 'صَفَر', 'رَبِيع الأَوَّل', 'رَبِيع الآخِر', 'جُمَادَى الأُولَى', 'جُمَادَى الآخِرَة', 'رَجَب', 'شَعْبَان', 'رَمَضَان', 'شَوَّال', 'ذُو القِعْدَة', 'ذُو الحِجَّة'];
const WD_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const WD_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WD_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const toArDigits = (n: number | string) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** বাংলাদেশের সংশোধিত বাংলা সন (১৯৮৭): প্রথম ৫ মাস ৩১, বাকি ৩০ (ফাল্গুন লিপ ইয়ারে ৩১); ১৪ এপ্রিল নববর্ষ */
export function banglaDate(d: Date) {
  const y = d.getFullYear();
  let start = new Date(y, 3, 14);
  let by = y - 593;
  const day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (day0 < start) { start = new Date(y - 1, 3, 14); by = y - 594; }
  let diff = Math.round((day0.getTime() - start.getTime()) / 86400000);
  const lens = [31, 31, 31, 31, 31, 30, 30, 30, 30, 30, isLeap(start.getFullYear() + 1) ? 31 : 30, 30];
  let m = 0;
  while (m < 11 && diff >= lens[m]) { diff -= lens[m]; m++; }
  return { day: diff + 1, month: m, monthName: BN_MONTHS[m], year: by };
}

/** হিজরি তারিখ: উম্মুল কুরা ক্যালেন্ডার থেকে, বাংলাদেশের চাঁদ দেখা অনুযায়ী offset (সাধারণত -১) দিয়ে সমন্বয় */
export function hijriDate(d: Date, offsetDays = -1): { day: number; month: number; year: number } | null {
  try {
    const shifted = new Date(d.getTime() + offsetDays * 86400000);
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(shifted);
    const g = (t: string) => parseInt(parts.find((p) => p.type === t)?.value || '0', 10);
    const r = { day: g('day'), month: g('month'), year: g('relatedYear') || g('year') };
    if (!r.day || !r.month || !r.year) return null;
    return r;
  } catch { return null; }
}

export function calendarLines(d: Date, hijriOffset = -1) {
  const h = hijriDate(d, hijriOffset);
  const b = banglaDate(d);
  const wd = d.getDay();
  return {
    bn: `${WD_BN[wd]}, ${bn(b.day)} ${b.monthName} ${bn(b.year)} বঙ্গাব্দ`,
    bnDay: `${WD_BN[wd]}, ${bn(b.day)}`,
    bnMonthYear: `${b.monthName} ${bn(b.year)}`,
    enDay: `${WD_EN[wd]}, ${d.getDate()}`,
    enMonthYear: `${EN_MONTHS[d.getMonth()]} ${d.getFullYear()}`,
    en: `${WD_EN[wd]}, ${d.getDate()} ${EN_MONTHS[d.getMonth()]} ${d.getFullYear()}`,
    ar: h ? `${WD_AR[wd]}، ${toArDigits(h.day)} ${HJ_MONTHS_AR[h.month - 1]} ${toArDigits(h.year)} هـ` : '',
    arHijri: h ? `${toArDigits(h.day)} ${HJ_MONTHS_AR[h.month - 1]} ${toArDigits(h.year)} هـ` : '',
    hijriBn: h ? `${bn(h.day)} ${HJ_MONTHS_BN[h.month - 1]} ${bn(h.year)} হিজরি` : '',
    hijriEn: h ? `${h.day} ${HJ_MONTHS_EN[h.month - 1]} ${h.year} AH` : '',
    hijri: h,
    bangla: b,
  };
}
export { BN_MONTHS, HJ_MONTHS_BN };
