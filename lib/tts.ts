// অনুবাদ পড়ে শোনানো: ১) Cloudflare Worker-এর মাধ্যমে নিউরাল বাংলা ভয়েস (settings/invite.ttsUrl), ২) না হলে/ব্যর্থ হলে ফোনের নিজস্ব বাংলা TTS
import { db } from './firebase';
import { doc, getDoc } from 'firebase/firestore';

let urlP: Promise<string> | null = null;
function workerUrl(): Promise<string> {
  if (!urlP) {
    urlP = (async () => {
      try { const c = localStorage.getItem('huda_tts_url'); if (c) { void refresh(); return c; } } catch {}
      return refresh();
    })();
  }
  return urlP;
}
async function refresh(): Promise<string> {
  try {
    const s = await getDoc(doc(db, 'settings', 'invite'));
    const u = String((s.data() as any)?.ttsUrl || '').trim();
    try { localStorage.setItem('huda_tts_url', u); } catch {}
    return u;
  } catch { return ''; }
}

let token = 0;
let curAudio: HTMLAudioElement | null = null;
let curBlobUrl = '';

export function stopSpeak() {
  token++;
  try { curAudio?.pause(); } catch {}
  curAudio = null;
  if (curBlobUrl) { try { URL.revokeObjectURL(curBlobUrl); } catch {} curBlobUrl = ''; }
  try { window.speechSynthesis?.cancel(); } catch {}
}

const clean = (t: string) => t.replace(/\[\d+\]|\*+|<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
function chunks(t: string, max = 380): string[] {
  const parts = (t.match(/[^।\.\?!;:]+[।\.\?!;:]*\s*/g) || [t]).map((x) => x.trim()).filter(Boolean); const out: string[] = []; let cur = '';
  for (const p of parts) {
    if ((cur + ' ' + p).length > max && cur) { out.push(cur); cur = p; } else cur = cur ? cur + ' ' + p : p;
  }
  if (cur) out.push(cur);
  return out.flatMap((c) => (c.length > max + 100 ? c.match(new RegExp(`.{1,${max}}(\\s|$)`, 'g')) || [c] : [c]));
}

function deviceSpeak(text: string, my: number): Promise<void> {
  return new Promise((res, rej) => {
    const ss = window.speechSynthesis;
    if (!ss || typeof SpeechSynthesisUtterance === 'undefined') { rej(new Error('no-tts')); return; }
    const u = new SpeechSynthesisUtterance(text); u.lang = 'bn-BD'; u.rate = 0.95;
    const v = ss.getVoices().find((x) => /^bn/i.test(x.lang)); if (v) u.voice = v;
    u.onend = () => res(); u.onerror = () => (my === token ? rej(new Error('tts-err')) : res());
    ss.speak(u);
  });
}

async function workerPlay(url: string, text: string, voice: string, my: number): Promise<void> {
  const r = await fetch(`${url}${url.includes('?') ? '&' : '?'}voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(text)}`);
  if (!r.ok) throw new Error('worker');
  const b = await r.blob();
  if (!b.size) throw new Error('empty');
  if (my !== token) return;
  curBlobUrl = URL.createObjectURL(b);
  const a = new Audio(curBlobUrl); curAudio = a;
  await new Promise<void>((res, rej) => { a.onended = () => res(); a.onerror = () => rej(new Error('audio')); a.play().catch(rej); });
}

/** বাংলা টেক্সট পড়ে শোনায়। শেষ হলে/থামলে onEnd ডাকা হয়। */
export async function speakBn(raw: string, onEnd: () => void, onNote?: (m: string) => void) {
  stopSpeak();
  const my = token;
  const text = clean(raw); if (!text) { onEnd(); return; }
  let voice = 'bn-BD-PradeepNeural'; try { if (localStorage.getItem('huda_tts_voice') === 'f') voice = 'bn-BD-NabanitaNeural'; } catch {}
  const url = await workerUrl();
  let useWorker = !!url;
  try {
    for (const c of chunks(text)) {
      if (my !== token) return;
      if (useWorker) {
        try { await workerPlay(url, c, voice, my); continue; } catch { useWorker = false; onNote?.('নিউরাল ভয়েস পাওয়া যায়নি — ফোনের ভয়েস চলছে'); }
      }
      await deviceSpeak(c, my);
    }
  } catch { if (my === token) onNote?.('বাংলা ভয়েস পাওয়া যায়নি — ফোনের সেটিংসে Google TTS-এর বাংলা ভয়েস নামান'); }
  if (my === token) onEnd();
}
