// অ্যাডমিন থেকে নির্বাচনযোগ্য ফন্ট ও লেখার রং (settings/theme)
export const FONTS: { id: string; name: string; family: string; css: string }[] = [
  { id: 'hind', name: 'হিন্দ শিলিগুড়ি (ডিফল্ট)', family: 'Hind Siliguri', css: 'Hind+Siliguri:wght@400;500;600;700' },
  { id: 'anek', name: 'অনেক বাংলা (আধুনিক)', family: 'Anek Bangla', css: 'Anek+Bangla:wght@400..800' },
  { id: 'notosans', name: 'নোটো সান্স বেঙ্গলি (পরিষ্কার)', family: 'Noto Sans Bengali', css: 'Noto+Sans+Bengali:wght@400..800' },
  { id: 'notoserif', name: 'নোটো সেরিফ বেঙ্গলি (গম্ভীর)', family: 'Noto Serif Bengali', css: 'Noto+Serif+Bengali:wght@400..800' },
  { id: 'tiro', name: 'তিরো বাংলা (ক্লাসিক)', family: 'Tiro Bangla', css: 'Tiro+Bangla' },
  { id: 'baloo', name: 'বালু দা ২ (গোলাকার)', family: 'Baloo Da 2', css: 'Baloo+Da+2:wght@400..800' },
  { id: 'atma', name: 'আত্মা (সাজানো)', family: 'Atma', css: 'Atma:wght@400;500;600;700' },
  { id: 'mina', name: 'মীনা (হাতের লেখার ছাঁদ)', family: 'Mina', css: 'Mina:wght@400;700' },
  { id: 'galada', name: 'গালাদা (অলংকৃত)', family: 'Galada', css: 'Galada' },
];

export const TEXT_COLORS: { id: string; name: string; value: string }[] = [
  { id: 'white', name: 'সাদা (ডিফল্ট)', value: '' },
  { id: 'gold', name: 'সোনালি', value: '#f1d78a' },
  { id: 'cream', name: 'ক্রিম', value: '#fdf3d8' },
  { id: 'mint', name: 'হালকা সবুজ', value: '#c4f1d6' },
  { id: 'sky', name: 'আকাশি', value: '#bfe6f7' },
];

export function loadFont(id: string) {
  const f = FONTS.find((x) => x.id === id);
  if (!f || typeof document === 'undefined') return;
  const lid = 'gf-' + f.id;
  if (document.getElementById(lid)) return;
  const l = document.createElement('link');
  l.id = lid; l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?family=${f.css}&display=swap`;
  document.head.appendChild(l);
}

export function applyTheme(t: { font?: string; text?: string } | null | undefined) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const f = FONTS.find((x) => x.id === t?.font);
  if (f && f.id !== 'hind') {
    loadFont(f.id);
    root.style.setProperty('--app-font', `"${f.family}", "Hind Siliguri", sans-serif`);
    root.setAttribute('data-appfont', '1');
  } else { root.removeAttribute('data-appfont'); root.style.removeProperty('--app-font'); }
  const c = TEXT_COLORS.find((x) => x.id === t?.text);
  if (c && c.value) { root.style.setProperty('--app-text', c.value); root.setAttribute('data-apptext', '1'); }
  else { root.removeAttribute('data-apptext'); root.style.removeProperty('--app-text'); }
}
