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
