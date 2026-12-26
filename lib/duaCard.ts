import { DEFAULT_APP_LINK } from './invite';
import type { Dua } from './duaData';
import { BENGALI_SURAH_NAMES } from './surahNames';
import { getCache, setCache } from './cache';
import { db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';

export type CardTheme = 'gold' | 'night' | 'ivory';
export const CARD_PAL: Record<CardTheme, { bg1: string; bg2: string; frame: string; ar: string; bn: string; mut: string; chip: string; foot: string; footTx: string }> = {
  gold:  { bg1: '#001a1a', bg2: '#004646', frame: '#fcd34d', ar: '#fde68a', bn: '#fef3c7', mut: '#d9c58a', chip: 'rgba(252,211,77,.16)', foot: 'rgba(0,0,0,.35)', footTx: '#fef3c7' },
  night: { bg1: '#0b0a1f', bg2: '#1f1a5c', frame: '#9db4ff', ar: '#ffffff', bn: '#eef0ff', mut: '#aab0d8', chip: 'rgba(157,180,255,.16)', foot: 'rgba(0,0,0,.35)', footTx: '#eef0ff' },
  ivory: { bg1: '#f7f4e9', bg2: '#e4eee3', frame: '#b7791f', ar: '#0b2e28', bn: '#16403a', mut: '#6a7d6f', chip: 'rgba(183,121,31,.14)', foot: 'rgba(11,46,40,.08)', footTx: '#16403a' },
};
export const CARD_MESSAGE = 'এমন সুন্দর দোয়ার কার্ড পেতেই নয় — পূর্ণাঙ্গ ইসলামে প্রবেশ করতে হুদা ইউনি অ্যাপ ইনস্টল করুন এবং আমাদের সাথে যুক্ত হোন।';

const bnNum = (n: number | string) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);
export const refText = (d: Dua) => `${BENGALI_SURAH_NAMES[d.s] || ''} ${bnNum(d.s)}:${bnNum(d.a)}${d.e > d.a ? '-' + bnNum(d.e) : ''}`;
const short = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/); const lines: string[] = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function fit(ctx: CanvasRenderingContext2D, text: string, family: string, maxW: number, maxH: number, start: number, min: number, lhMul: number, weight = '') {
  let size = start;
  for (;;) {
    ctx.font = `${weight} ${size}px ${family}`.trim();
    const lines = wrap(ctx, text, maxW);
    if (size <= min || lines.length * size * lhMul <= maxH) return { size, lines, lh: size * lhMul };
    size -= 2;
  }
}
function loadImg(src: string, cors = false): Promise<HTMLImageElement | null> {
  return new Promise((res) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}
function ensureSerifFont() {
  if (!document.querySelector('link[data-nsb]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-nsb', '1');
    l.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+Bengali:wght@400..800&display=swap'; document.head.appendChild(l);
  }
}
// হোম পেজের লোগো: অ্যাডমিনের দেওয়া লোগো (ক্যাশে থাকলে) — ক্যানভাসে নিরাপদ না হলে ডিফল্ট লোগো
async function homeLogo(): Promise<HTMLImageElement | null> {
  let url = ''; try { url = String(getCache('logoUrl') || ''); } catch {}
  if (!url) { try { const g = await getDoc(doc(db, 'settings', 'general')); url = String((g.data() as any)?.logoUrl || ''); if (url) setCache('logoUrl', url); } catch {} }
  if (url) { const i = await loadImg(url, true); if (i) return i; }
  return loadImg('/images/logo.png');
}

export async function makeDuaCard(d: Dua, theme: CardTheme, links: { app: string; wa: string }): Promise<Blob | null> {
  const P = CARD_PAL[theme]; const W = 1080, H = 1500;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d')!;
  ensureSerifFont();
  const AR = "'Amiri','Scheherazade New','Noto Naskh Arabic','Traditional Arabic',serif";
  try { await Promise.all([document.fonts.load("48px 'Amiri'"), document.fonts.load("36px 'Noto Serif Bengali'", 'বাংলা দোয়া'), document.fonts.load("bold 36px 'Noto Serif Bengali'", 'বাংলা দোয়া')]); } catch {}
  const BN = `'Noto Serif Bengali','Hind Siliguri',serif`;
  // পটভূমি
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.bg2); g.addColorStop(1, P.bg1);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const bg = await loadImg('/images/homebg.webp');
  if (bg) {
    const sc = Math.max(W / bg.width, H / bg.height); const bw = bg.width * sc, bh = bg.height * sc;
    ctx.globalAlpha = theme === 'ivory' ? 0.16 : 0.55; ctx.drawImage(bg, (W - bw) / 2, (H - bh) / 2, bw, bh); ctx.globalAlpha = 1;
    const ov = ctx.createLinearGradient(0, 0, 0, H); const a1 = theme === 'ivory' ? '247,244,233' : '0,10,12';
    ov.addColorStop(0, `rgba(${a1},${theme === 'ivory' ? .55 : .55})`); ov.addColorStop(.5, `rgba(${a1},${theme === 'ivory' ? .72 : .5})`); ov.addColorStop(1, `rgba(${a1},${theme === 'ivory' ? .85 : .78})`);
    ctx.fillStyle = ov; ctx.fillRect(0, 0, W, H);
  }
  const rg = ctx.createRadialGradient(W / 2, 260, 40, W / 2, 260, 700); rg.addColorStop(0, theme === 'ivory' ? 'rgba(183,121,31,.10)' : 'rgba(255,255,255,.10)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  // দুই স্তরের ফ্রেম ও কোণার অলংকার
  ctx.strokeStyle = P.frame; ctx.lineWidth = 4; ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.globalAlpha = .45; ctx.lineWidth = 2; ctx.strokeRect(54, 54, W - 108, H - 108); ctx.globalAlpha = 1;
  ctx.fillStyle = P.frame;
  for (const [x, y] of [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-12, -12, 24, 24); ctx.restore(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  // শিরোনাম
  const logo = await homeLogo(); let y = 130;
  if (logo) { const s = 92; ctx.save(); ctx.beginPath(); ctx.arc(W / 2, 86 + s / 2, s / 2, 0, 7); ctx.clip(); ctx.drawImage(logo, W / 2 - s / 2, 86, s, s); ctx.restore(); y = 210; }
  ctx.direction = 'ltr'; ctx.fillStyle = P.frame; ctx.font = `bold 40px ${BN}`; ctx.fillText('হুদা ইউনিভার্সিটি', W / 2, y + 30);
  ctx.fillStyle = P.mut; ctx.font = `28px ${BN}`; ctx.fillText('কুরআনের দোয়া', W / 2, y + 72);
  // রেফারেন্স চিপ
  const ref = `${refText(d)}  •  ${d.w}`; ctx.font = `bold 28px ${BN}`;
  const cw = Math.min(W - 160, ctx.measureText(ref).width + 56); ctx.fillStyle = P.chip; ctx.strokeStyle = P.frame; ctx.lineWidth = 1.5;
  const cy = y + 100; ctx.beginPath(); (ctx as any).roundRect ? (ctx as any).roundRect(W / 2 - cw / 2, cy, cw, 54, 27) : ctx.rect(W / 2 - cw / 2, cy, cw, 54); ctx.fill(); ctx.stroke();
  ctx.fillStyle = P.frame; ctx.fillText(ref, W / 2, cy + 37);
  // আরবি
  const top = cy + 90, footTop = H - 330; const avail = footTop - top - 20;
  const arBox = Math.round(avail * 0.56), bnBox = avail - arBox - 60;
  ctx.direction = 'rtl'; ctx.fillStyle = P.ar;
  const A = fit(ctx, d.ar, AR, W - 200, arBox, 72, 32, 1.85);
  ctx.font = `${A.size}px ${AR}`; ctx.direction = 'rtl';
  let ty = top + (arBox - A.lines.length * A.lh) / 2 + A.size * 1.05;
  for (const l of A.lines) { ctx.fillText(l, W / 2, ty); ty += A.lh; }
  // অলংকার-রেখা
  const oy = top + arBox + 14; ctx.fillStyle = P.frame; ctx.globalAlpha = .8;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(W / 2 + i * 26, oy, i === 0 ? 5 : 3, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  // বাংলা অর্থ
  ctx.direction = 'ltr'; ctx.fillStyle = P.bn;
  const B = fit(ctx, d.bn, BN, W - 180, bnBox, 46, 26, 1.6);
  ctx.font = `${B.size}px ${BN}`; let by = oy + 52 + (bnBox - B.lines.length * B.lh) / 2 + B.size * 0.8;
  for (const l of B.lines) { ctx.fillText(l, W / 2, by); by += B.lh; }
  // ফুটার প্যানেল
  ctx.fillStyle = P.foot; ctx.fillRect(60, footTop, W - 120, H - 60 - footTop);
  ctx.fillStyle = P.footTx; ctx.direction = 'ltr';
  const M = fit(ctx, CARD_MESSAGE, BN, W - 190, 130, 32, 22, 1.5, 'bold');
  ctx.font = `bold ${M.size}px ${BN}`; let my = footTop + 52;
  for (const l of M.lines) { ctx.fillText(l, W / 2, my); my += M.lh; }
  ctx.font = `28px ${BN}`; ctx.fillStyle = P.frame;
  const ly = Math.max(my + 14, footTop + 170);
  ctx.fillText(`📲 অ্যাপ: ${short(links.app)}`, W / 2, ly);
  ctx.fillText(`💬 হোয়াটসঅ্যাপ গ্রুপ: ${short(links.wa)}`, W / 2, ly + 48);
  return new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
}

export const blobToBase64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(b); });
export const duaPlainText = (d: Dua, links: { app: string; wa: string }) =>
  `${d.ar}\n\n${d.bn}\n\n— ${refText(d)}\n\n${CARD_MESSAGE}\n📲 অ্যাপ: ${links.app || DEFAULT_APP_LINK}\n💬 হোয়াটসঅ্যাপ গ্রুপ: ${links.wa || ''}`.trim();
