// মোবাইল নম্বর পরিষ্কার ও যাচাই (বাংলাদেশি ও বিদেশি দুটোই চলবে)
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

export function normalizePhone(raw: string): { ok: boolean; value: string; error?: string } {
  let s = (raw || '').trim();
  // বাংলা সংখ্যা -> ইংরেজি
  s = s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
  // স্পেস, ড্যাশ, ব্র্যাকেট, ডট বাদ
  s = s.replace(/[\s\-().]/g, '');
  // 00 দিয়ে শুরু হলে + ধরা
  if (s.startsWith('00')) s = '+' + s.slice(2);
  // +8801XXXXXXXXX বা 8801XXXXXXXXX -> 01XXXXXXXXX
  if (/^\+?880\d{10}$/.test(s)) s = '0' + s.replace(/^\+?880/, '');

  if (!/^\+?\d{7,15}$/.test(s)) {
    return {
      ok: false,
      value: s,
      error: 'সঠিক মোবাইল নম্বর লিখুন। বিদেশি নম্বর হলে দেশের কোডসহ লিখুন (যেমন +966XXXXXXXXX)।',
    };
  }
  // বাংলাদেশি ফরম্যাট (01 দিয়ে শুরু) হলে ঠিক ১১ সংখ্যা
  if (/^01/.test(s) && !/^01\d{9}$/.test(s)) {
    return { ok: false, value: s, error: 'বাংলাদেশি নম্বর ১১ সংখ্যার হতে হবে (যেমন 01XXXXXXXXX)।' };
  }
  return { ok: true, value: s };
}
