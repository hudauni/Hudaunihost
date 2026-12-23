// পেজের ছবি তোলা (অফলাইন ভল্টের জন্য): শরীরের HTML + সাইটের CSS; ছবি/ফন্ট আলাদা ভাণ্ডারে একবারই জমে।
export type Captured = {
  html: string; title: string; bodyClass: string;
  css: string; htmlClass: string; htmlStyle: string;
  paths: string[];                 // এই পেজে ব্যবহৃত ছবি/ফন্টের পাথ
};

const MAX_ASSET = 1_500_000;
const URL_RE_CSS = /url\((["']?)([^)"']+)\1\)/g;
const URL_RE_HTML = /url\((&quot;|"|')?(\/[^)"'&\s]+)(?:&quot;|"|')?\)/g;
const ATTR_RE = /\s(?:src|poster)="(\/[^"#]+)"/g;

export function capturePage(doc: Document, origin: string): Captured {
  const clone = doc.body.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('script,iframe,video,noscript,#huda-boot,#huda-offline,[data-nosnap],next-route-announcer').forEach((e) => e.remove());
  clone.querySelectorAll('[class*="lg:flex"]').forEach((e) => { if ((e as HTMLElement).className.includes('hidden')) e.remove(); });
  let html = clone.innerHTML.split(origin + '/').join('/');
  const paths = new Set<string>();
  html.replace(URL_RE_HTML, (m, _q, u) => { paths.add(u); return m; });
  html.replace(ATTR_RE, (m, u) => { paths.add(u); return m; });
  let css = '';
  for (const sh of Array.from(doc.styleSheets)) {
    try {
      const base = sh.href || doc.baseURI;
      const rules = Array.from(sh.cssRules).map((r) => r.cssText).join('\n');
      css += rules.replace(URL_RE_CSS, (m, q, u) => {
        if (u.startsWith('data:') || u.startsWith('#')) return m;
        try {
          const a = new URL(u, base);
          if (a.origin !== origin) return m;
          const p = a.pathname + a.search; paths.add(p);
          return `url(${q}${p}${q})`;
        } catch { return m; }
      }) + '\n';
    } catch {}
  }
  const de = doc.documentElement;
  return { html, title: doc.title || '', bodyClass: doc.body.className, css, htmlClass: de.className, htmlStyle: de.getAttribute('style') || '', paths: [...paths] };
}

function b64(buf: ArrayBuffer): string {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
export async function fetchAsset(path: string, origin: string, fetcher: typeof fetch = fetch): Promise<string | null> {
  try {
    const r = await fetcher(origin + path);
    if (!r.ok) return null;
    const buf = await r.arrayBuffer();
    if (buf.byteLength > MAX_ASSET) return null;
    const type = (r.headers.get('content-type') || 'application/octet-stream').split(';')[0];
    return `data:${type};base64,${b64(buf)}`;
  } catch { return null; }
}

export function hashStr(s: string): string {
  let h = 5381; for (let i = 0; i < s.length; i += 3) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return s.length.toString(36) + '-' + h.toString(36);
}
