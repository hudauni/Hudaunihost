"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Heart, Copy, Share2, BookOpen, Search, Sparkles, EyeOff, Minus, Plus, Check, Loader2, Play, Repeat, Repeat1, Library, Volume2, VolumeX } from 'lucide-react';
import { speakBn, stopSpeak } from '@/lib/tts';
import { TafsirSheet } from '@/components/QuranExtras';
import { AYAH_COUNTS, TAFSIRS } from '@/lib/quranExtras';
import Navbar from '@/components/Navbar';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { DEFAULT_APP_LINK } from '@/lib/invite';
import { DUAS, CAT_NAME, type Dua, type DuaCat } from '@/lib/duaData';
import { BENGALI_SURAH_NAMES } from '@/lib/surahNames';
import { normAr, normBn } from '@/lib/quranSearch';
import { makeDuaCard, blobToBase64, duaPlainText, refText, CARD_MESSAGE, type CardTheme } from '@/lib/duaCard';

type Theme = CardTheme;
const THEMES: Record<Theme, { name: string; v: Record<string, string> }> = {
  gold: { name: 'সোনালি', v: { '--bg1': '#001a1a', '--bg2': '#004040', '--card': 'rgba(255,255,255,.05)', '--bd': 'rgba(252,211,77,.50)', '--acc': '#fde68a', '--ar': '#fde68a', '--tx': '#fef3c7', '--mut': '#d9c58a', '--chip': 'rgba(252,211,77,.14)', '--on': '#fcd34d', '--onTx': '#3a2a00' } },
  night: { name: 'নাইট', v: { '--bg1': '#0b0a1f', '--bg2': '#1b1650', '--card': 'rgba(255,255,255,.07)', '--bd': 'rgba(157,180,255,.40)', '--acc': '#9db4ff', '--ar': '#ffffff', '--tx': '#eef0ff', '--mut': '#aab0d8', '--chip': 'rgba(157,180,255,.14)', '--on': '#9db4ff', '--onTx': '#0b0a1f' } },
  ivory: { name: 'আইভরি', v: { '--bg1': '#f7f4e9', '--bg2': '#e4eee3', '--card': 'rgba(255,255,255,.75)', '--bd': 'rgba(183,121,31,.45)', '--acc': '#9a6212', '--ar': '#0b2e28', '--tx': '#16403a', '--mut': '#5f7566', '--chip': 'rgba(183,121,31,.12)', '--on': '#b7791f', '--onTx': '#ffffff' } },
};
const bnNum = (n: number | string) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);
const rd = (k: string, def: string) => { try { return localStorage.getItem(k) ?? def; } catch { return def; } };
const wr = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };
const TAGS = ['ক্ষমা', 'হিদায়াত', 'পিতা-মাতা', 'সন্তান', 'পরিবার', 'ধৈর্য', 'রিযিক', 'সুরক্ষা', 'সাহায্য', 'তাওয়াক্কুল', 'কৃতজ্ঞতা', 'জান্নাত', 'ইলম', 'বিপদ', 'ঈমান'];
const key = (d: Dua) => `${d.s}:${d.a}`;

export default function DuaPage() {
  const [theme, setTheme] = useState<Theme>('gold');
  const [tab, setTab] = useState<'all' | DuaCat | 'fav' | 'nabi'>('all');
  const [tag, setTag] = useState(''); const [surah, setSurah] = useState(0); const [q, setQ] = useState('');
  const [favs, setFavs] = useState<string[]>([]); const [fs, setFs] = useState(28);
  const [mem, setMem] = useState<'' | 'bn' | 'ar'>(''); const [shown, setShown] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(''); const [toast, setToast] = useState(''); const [copied, setCopied] = useState('');
  const [links, setLinks] = useState({ app: DEFAULT_APP_LINK, wa: '' });
  const [limit, setLimit] = useState(30);
  // তেলাওয়াত: ১ম চাপ = চালু, ২য় = রিপিট, ৩য় = বন্ধ
  const aud = useRef<HTMLAudioElement | null>(null); const loopRef = useRef(false);
  const [pk, setPk] = useState(''); const [loopOn, setLoopOn] = useState(false);
  const stopAudio = () => { const a = aud.current; if (a) { a.onended = null; a.onerror = null; a.pause(); a.src = ''; } aud.current = null; loopRef.current = false; setLoopOn(false); setPk(''); };
  useEffect(() => () => stopAudio(), []); // eslint-disable-line
  const playDua = (d: Dua) => {
    const k = key(d);
    if (pk === k && !loopRef.current) { loopRef.current = true; setLoopOn(true); return; }
    if (pk === k) { stopAudio(); return; }
    stopAudio(); stopSpeak(); setSpk(''); setPk(k);
    const urls: string[] = [];
    for (let a = d.a; a <= Math.max(d.a, d.e); a++) urls.push(`https://everyayah.com/data/Alafasy_128kbps/${String(d.s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`);
    let i = 0;
    const run = () => {
      const au = new Audio(urls[i]); aud.current = au;
      au.onended = () => { i++; if (i >= urls.length) { if (loopRef.current) { i = 0; run(); } else stopAudio(); } else run(); };
      au.onerror = () => { stopAudio(); flash('তেলাওয়াত চালানো যায়নি — ইন্টারনেট দেখুন'); };
      au.play().catch(() => {});
    };
    run();
  };
  const [spk, setSpk] = useState('');
  const speakDua = (d: Dua) => {
    const k = key(d);
    if (spk === k) { stopSpeak(); setSpk(''); return; }
    stopAudio(); setSpk(k);
    speakBn(d.bn, () => setSpk((c) => (c === k ? '' : c)), (m) => flash(m));
  };
  useEffect(() => () => stopSpeak(), []);
  const [tafAt, setTafAt] = useState<{ s: number; a: number } | null>(null);
  const [tafEd, setTafEd] = useState('bn-tafseer-ibn-e-kaseer');
  useEffect(() => { try { const e = localStorage.getItem('quran_tafsir'); if (e && TAFSIRS.some((x) => x.id === e)) setTafEd(e); } catch {} }, []);
  const changeTaf = (v: string) => { setTafEd(v); try { localStorage.setItem('quran_tafsir', v); } catch {} };

  useEffect(() => {
    const t = rd('dua_theme', 'gold'); if (t === 'gold' || t === 'night' || t === 'ivory') setTheme(t);
    try { setFavs(JSON.parse(rd('dua_favs', '[]'))); } catch {}
    const f = parseInt(rd('dua_fs', '28')); if (f >= 20 && f <= 44) setFs(f);
    if (!document.getElementById('gf-dua')) { const l = document.createElement('link'); l.id = 'gf-dua'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Hind+Siliguri:wght@400;600;700&display=swap'; document.head.appendChild(l); }
    (async () => { try { const s = await getDoc(doc(db, 'settings', 'invite')); const d: any = s.exists() ? s.data() : {}; setLinks({ app: d.appLink || DEFAULT_APP_LINK, wa: d.whatsappLink || '' }); } catch {} })();
  }, []);
  const pick = (t: Theme) => { setTheme(t); wr('dua_theme', t); };
  const toggleFav = (d: Dua) => setFavs((p) => { const n = p.includes(key(d)) ? p.filter((x) => x !== key(d)) : [...p, key(d)]; wr('dua_favs', JSON.stringify(n)); return n; });
  const setSize = (n: number) => { const v = Math.max(20, Math.min(44, n)); setFs(v); wr('dua_fs', String(v)); };
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); };

  const index = useMemo(() => DUAS.map((d) => ({ ar: normAr(d.ar), bn: normBn(d.bn + ' ' + d.w) })), []);
  const list = useMemo(() => {
    const nq = q.trim() ? (/[\u0600-\u06FF]/.test(q) ? normAr(q) : normBn(q)) : '';
    const isAr = /[\u0600-\u06FF]/.test(q);
    return DUAS.map((d, i) => ({ d, i })).filter(({ d, i }) => {
      if (tab === 'fav' && !favs.includes(key(d))) return false;
      if (tab === 'nabi') { if (!/\(আ\.\)/.test(d.w)) return false; }
      else if (tab !== 'all' && tab !== 'fav' && d.c !== tab) return false;
      if (tag && !d.t.includes(tag)) return false;
      if (surah && d.s !== surah) return false;
      if (nq && !(isAr ? index[i].ar : index[i].bn).includes(nq)) return false;
      return true;
    });
  }, [tab, tag, surah, q, favs, index]);
  useEffect(() => { setLimit(30); }, [tab, tag, surah, q]);

  const today = useMemo(() => { const ds = DUAS.filter((d) => d.c === 'd'); const n = new Date(); const day = Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(n.getFullYear(), 0, 0)) / 864e5); return ds[day % ds.length]; }, []);
  const usedSurahs = useMemo(() => Array.from(new Set(DUAS.map((d) => d.s))), []);

  const copy = async (d: Dua) => { try { await navigator.clipboard.writeText(duaPlainText(d, links)); setCopied(key(d)); setTimeout(() => setCopied(''), 1800); } catch { flash('কপি করা যায়নি'); } };
  const shareCard = async (d: Dua) => {
    setBusy(key(d));
    try {
      const blob = await makeDuaCard(d, theme, links); if (!blob) throw new Error('x');
      const text = `${refText(d)}\n\n${CARD_MESSAGE}\n📲 অ্যাপ: ${links.app}\n💬 হোয়াটসঅ্যাপ গ্রুপ: ${links.wa}`;
      const cap = (window as any).Capacitor;
      if (cap?.nativePromise && cap?.isNativePlatform?.()) {
        try {
          const b64 = await blobToBase64(blob);
          const w = await cap.nativePromise('Filesystem', 'writeFile', { path: `dua-card-${d.s}-${d.a}.png`, directory: 'CACHE', data: b64 });
          await cap.nativePromise('Share', 'share', { title: 'কুরআনের দোয়া', text, files: [w.uri], dialogTitle: 'দোয়ার কার্ড শেয়ার করুন' });
          return;
        } catch (e: any) { if (e && /cancel/i.test(String(e.message || e))) return; /* নিচে বিকল্প */ }
        try { await cap.nativePromise('Share', 'share', { title: 'কুরআনের দোয়া', text: duaPlainText(d, links), dialogTitle: 'শেয়ার করুন' }); flash('ছবি পাঠানো যায়নি — লেখা আকারে শেয়ার হয়েছে'); return; } catch {}
      }
      const file = new File([blob], `dua-${d.s}-${d.a}.png`, { type: 'image/png' });
      if ((navigator as any).canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text, title: 'কুরআনের দোয়া' }); return; } catch (e: any) { if (e?.name === 'AbortError') return; } }
      const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
      flash('কার্ডটি ডাউনলোড হয়েছে');
    } catch { flash('কার্ড বানানো যায়নি — আবার চেষ্টা করুন'); }
    finally { setBusy(''); }
  };

  const card = (d: Dua, no: number, hl?: boolean) => {
    const k = key(d); const open = !!shown[k];
    const hideAr = mem === 'ar' && !open, hideBn = mem === 'bn' && !open;
    return (
      <article id={`dua-${d.s}-${d.a}`} className="dcard" style={hl ? { borderColor: 'var(--on)' } : undefined}>
        <div className="dno">{bnNum(no)}</div>
        <div className="dref"><span><b>{refText(d)}</b></span><span>{d.w}</span></div>
        <div onClick={() => mem && setShown((p) => ({ ...p, [k]: !p[k] }))}>
          {hideAr ? <div className="dhide">আরবি মনে করুন — দেখতে চাপুন</div> : <p className="dar" dir="rtl" style={{ fontSize: fs }}>{d.ar}</p>}
          <div className="dorn" />
          {hideBn ? <div className="dhide">অর্থ মনে করুন — দেখতে চাপুন</div> : <p className="dbn">{d.bn}</p>}
        </div>
        <div className="dtags">{d.t.map((t) => <button key={t} onClick={() => { setTag(t); setTab('all'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{t}</button>)}</div>
        <div className="dact">
          <button onClick={() => toggleFav(d)} style={favs.includes(k) ? { color: '#f87171' } : undefined}><Heart size={16} fill={favs.includes(k) ? 'currentColor' : 'none'} /> প্রিয়</button>
          <button onClick={() => copy(d)}>{copied === k ? <Check size={16} /> : <Copy size={16} />} {copied === k ? 'কপি হয়েছে' : 'কপি'}</button>
          <button onClick={() => shareCard(d)} disabled={busy === k}>{busy === k ? <Loader2 size={16} className="animate-spin" /> : <Share2 size={16} />} কার্ড শেয়ার</button>
          <button onClick={() => playDua(d)} style={pk === k ? (loopOn ? { color: '#fbbf24' } : { color: '#34d399' }) : undefined}>{pk === k ? (loopOn ? <Repeat1 size={16} /> : <Repeat size={16} />) : <Play size={16} />} {pk === k ? (loopOn ? 'রিপিট চলছে' : 'রিপিট') : 'শুনুন'}</button>
          <button onClick={() => speakDua(d)} style={spk === k ? { color: '#22d3ee' } : undefined}>{spk === k ? <VolumeX size={16} /> : <Volume2 size={16} />} {spk === k ? 'থামান' : 'অনুবাদ'}</button>
          <button onClick={() => setTafAt({ s: d.s, a: d.a })}><Library size={16} /> তাফসির</button>
          <Link href={`/quran/${d.s}/#ayah-${d.s}-${d.a}`}><BookOpen size={16} /> আয়াত</Link>
        </div>
      </article>
    );
  };

  const groups: { s: number; items: { d: Dua; i: number }[] }[] = [];
  list.slice(0, limit).forEach((x) => { const g = groups[groups.length - 1]; if (g && g.s === x.d.s) g.items.push(x); else groups.push({ s: x.d.s, items: [x] }); });

  return (
    <div className="dpage font-bengali" style={THEMES[theme].v as React.CSSProperties}>
      <Navbar showHome={true} />
      <div className="dwrap">
        <h1 className="dh1">কুরআনের দোয়া</h1>
        <p className="dsub">কুরআনের শুরু থেকে শেষ পর্যন্ত — আয়াতের ধারাবাহিকতায় • মোট {bnNum(DUAS.length)}টি</p>

        <div className="dthemes">{(Object.keys(THEMES) as Theme[]).map((t) => <button key={t} onClick={() => pick(t)} className={theme === t ? 'on' : ''}>{THEMES[t].name}</button>)}</div>

        {tab === 'all' && !q && !tag && !surah && (
          <div className="dtoday"><div className="dtt"><Sparkles size={15} /> আজকের দোয়া</div>{card(today, DUAS.indexOf(today) + 1, true)}</div>
        )}

        <div className="dsearch"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="দোয়া খুঁজুন (আরবি বা বাংলা)…" /></div>
        <div className="dtabs">
          {([['all', 'সব'], ['d', 'দোয়া'], ['z', 'যিকর'], ['p', 'প্রশংসা'], ['nabi', 'নবীদের দোয়া'], ['fav', `প্রিয় (${bnNum(favs.length)})`]] as [string, string][]).map(([k, n]) => (
            <button key={k} onClick={() => setTab(k as any)} className={tab === k ? 'on' : ''}>{n}</button>))}
        </div>
        <div className="dchips">
          {tag && <button className="on" onClick={() => setTag('')}>{tag} ✕</button>}
          {TAGS.filter((t) => t !== tag).map((t) => <button key={t} onClick={() => setTag(t)}>{t}</button>)}
        </div>
        <div className="dtools">
          <select value={surah} onChange={(e) => setSurah(+e.target.value)}>
            <option value={0}>সব সূরা</option>
            {usedSurahs.map((s) => <option key={s} value={s}>{bnNum(s)}. {BENGALI_SURAH_NAMES[s]}</option>)}
          </select>
          <select value={mem} onChange={(e) => { setMem(e.target.value as any); setShown({}); }}>
            <option value="">মুখস্থ মোড বন্ধ</option><option value="bn">অর্থ ঢাকা (আরবি দেখে মনে করুন)</option><option value="ar">আরবি ঢাকা (অর্থ দেখে মনে করুন)</option>
          </select>
          <div className="dfs"><button onClick={() => setSize(fs - 2)} aria-label="ছোট"><Minus size={14} /></button><span>আরবি</span><button onClick={() => setSize(fs + 2)} aria-label="বড়"><Plus size={14} /></button></div>
        </div>
        {mem && <p className="dnote"><EyeOff size={12} className="inline" /> ঢাকা অংশ দেখতে কার্ডের লেখার ওপর চাপুন।</p>}

        <p className="dcount">{bnNum(list.length)}টি পাওয়া গেছে</p>
        {groups.map((g) => (
          <section key={g.s + '-' + g.items[0].i}>
            <div className="dsur"><b>সূরা {BENGALI_SURAH_NAMES[g.s]}</b><i /></div>
            <div className="dline">{g.items.map(({ d, i }) => <React.Fragment key={key(d)}>{card(d, i + 1)}</React.Fragment>)}</div>
          </section>
        ))}
        {list.length === 0 && <p className="dempty">{tab === 'fav' ? 'এখনো কোনো প্রিয় দোয়া নেই। কার্ডের ♡ চেপে যোগ করুন।' : 'কিছু পাওয়া যায়নি। অন্য শব্দ বা ফিল্টার চেষ্টা করুন।'}</p>}
        {limit < list.length && <button className="dmore" onClick={() => setLimit(limit + 30)}>আরও দেখুন ({bnNum(list.length - limit)}টি বাকি)</button>}
        <p className="dfoot">আরবি পাঠ কুরআনের মূল পাঠ থেকে যাচাই করা। যিকর ও প্রশংসা অংশে আছে আল্লাহর স্মরণ, ঘোষণা ও তাসবীহের আয়াত — যেগুলো সরাসরি “দোয়া” নয়।</p>
      </div>
      {toast && <div className="dtoast">{toast}</div>}
      {tafAt && <TafsirSheet s={tafAt.s} a={tafAt.a} count={AYAH_COUNTS[tafAt.s - 1]} sName={BENGALI_SURAH_NAMES[tafAt.s]} ed={tafEd} setEd={changeTaf} onGo={(a) => setTafAt({ s: tafAt.s, a })} onClose={() => setTafAt(null)} />}
      <style jsx global>{`
        .dpage{min-height:100vh;color:var(--tx);background:radial-gradient(900px 520px at 50% -8%,var(--bg2),var(--bg1))}
        .dwrap{max-width:600px;margin:0 auto;padding:84px 14px 70px}
        .dh1{text-align:center;font-size:28px;font-weight:700;color:var(--acc);margin:6px 0 2px}
        .dsub{text-align:center;color:var(--mut);font-size:12.5px;margin-bottom:12px}
        .dthemes{display:flex;gap:6px;justify-content:center;margin-bottom:14px}
        .dthemes button,.dtabs button,.dchips button{border:1px solid var(--bd);background:transparent;color:var(--tx);border-radius:18px;padding:5px 13px;font-size:12.5px;white-space:nowrap}
        .dthemes button.on,.dtabs button.on,.dchips button.on{background:var(--on);color:var(--onTx);font-weight:700}
        .dtabs,.dchips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.dtabs::-webkit-scrollbar,.dchips::-webkit-scrollbar{display:none}
        .dchips button{font-size:11.5px;color:var(--mut)}
        .dsearch{display:flex;align-items:center;gap:8px;border:1px solid var(--bd);background:var(--card);border-radius:14px;padding:0 12px;margin-bottom:10px;color:var(--mut)}
        .dsearch input{flex:1;background:transparent;border:0;outline:0;color:var(--tx);padding:11px 0;font-size:14px}
        .dtools{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 8px}.dtools select{flex:1;min-width:140px;background:var(--card);border:1px solid var(--bd);color:var(--tx);border-radius:12px;padding:8px;font-size:12.5px}.dtools option{color:#111}
        .dfs{display:flex;align-items:center;gap:8px;border:1px solid var(--bd);border-radius:12px;padding:4px 10px;font-size:12px;color:var(--mut)}.dfs button{padding:4px;color:var(--acc)}
        .dnote,.dcount{font-size:11.5px;color:var(--mut);text-align:center;margin:4px 0}
        .dtoday{margin:4px 0 14px}.dtt{display:flex;gap:6px;align-items:center;justify-content:center;color:var(--acc);font-weight:700;font-size:13px;margin-bottom:8px}
        .dsur{display:flex;align-items:center;gap:10px;margin:22px 0 10px}.dsur b{border:1px solid var(--on);color:var(--acc);border-radius:20px;padding:4px 14px;font-size:13px;background:var(--chip)}.dsur i{flex:1;height:1px;background:linear-gradient(90deg,var(--on),transparent);opacity:.5}
        .dline{position:relative}.dline:before{content:'';position:absolute;left:15px;top:0;bottom:0;width:2px;background:linear-gradient(var(--on),transparent);opacity:.3}
        .dline .dcard{margin-left:42px}
        .dtoday .dcard{margin-left:0}
        .dcard{position:relative;margin-bottom:16px;padding:16px 14px 10px;border-radius:22px;background:var(--card);border:1px solid var(--bd);box-shadow:0 10px 28px rgba(0,0,0,.2);backdrop-filter:blur(6px)}
        .dcard:before{content:'';position:absolute;inset:5px;border:1px solid var(--bd);border-radius:17px;opacity:.45;pointer-events:none}
        .dline .dno{position:absolute;left:-42px;top:14px;width:32px;height:32px;border-radius:50%;background:var(--bg1);border:1.5px solid var(--on);color:var(--acc);display:grid;place-items:center;font-weight:700;font-size:12px}
        .dtoday .dno{display:none}
        .dref{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--mut);margin-bottom:8px}.dref b{color:var(--acc)}
        .dar{font-family:'Amiri','Noto Naskh Arabic','Scheherazade New',serif;line-height:2.05;color:var(--ar);text-align:center;margin:4px 0 6px}
        .dorn{height:10px;margin:0 auto 8px;width:120px;background:radial-gradient(circle,var(--on) 2px,transparent 3px) 0 50%/20px 10px repeat-x;opacity:.7}
        .dbn{font-size:15.5px;line-height:1.85;text-align:center;color:var(--tx)}
        .dhide{border:1px dashed var(--bd);border-radius:14px;color:var(--mut);text-align:center;padding:18px 8px;font-size:13px;margin:6px 0}
        .dtags{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:10px 0 6px}.dtags button{font-size:11px;border-radius:12px;padding:2px 10px;background:var(--chip);color:var(--mut);border:1px solid var(--bd)}
        .dact{display:flex;flex-wrap:wrap;justify-content:space-around;border-top:1px solid var(--bd);margin-top:6px;padding-top:6px}.dact button,.dact a{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--acc);padding:6px 4px}
        .dempty{text-align:center;color:var(--mut);padding:30px 10px;font-size:14px}.dmore{display:block;margin:6px auto;border:1px solid var(--on);color:var(--acc);border-radius:20px;padding:8px 20px;font-size:13px}
        .dfoot{margin:24px 8px 0;text-align:center;font-size:11.5px;color:var(--mut);line-height:1.7}
        .dtoast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:rgba(0,0,0,.85);color:#fff;border-radius:18px;padding:10px 18px;font-size:13px;z-index:90;max-width:88%;text-align:center}
      `}</style>
    </div>
  );
}
