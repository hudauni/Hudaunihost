"use client";
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { ChevronLeft, MapPin, Bell, BellOff } from 'lucide-react';
import { computeDay, fmt, ampmBn, bn, NAMES, DEFAULT_ADJUST, DIVISIONS, forbiddenRanges } from '@/lib/prayer';
import { calendarLines, BN_MONTHS } from '@/lib/dates';
import { islamicDay } from '@/lib/countdown';
import { getLoc, setLoc, detectLoc, type Loc } from '@/lib/loc';

const ROWS: [string, string][] = [['sehri', 'সেহরি শেষ'], ['fajr', 'ফজর'], ['sunrise', 'সূর্যোদয়'], ['dhuhr', 'যোহর'], ['asr', 'আসর'], ['maghrib', 'মাগরিব / ইফতার'], ['isha', 'ইশা']];
const ALARM_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export default function PrayerPage() {
  const [loc, setL] = useState<Loc>({ lat: 23.7104, lng: 90.4074, name: 'ঢাকা' });
  const [now, setNow] = useState<Date | null>(null);
  const [month, setMonth] = useState(0); // আজ থেকে মাস-অফসেট
  const [alarm, setAlarm] = useState(false);
  const [msg, setMsg] = useState('');
  const [off, setOff] = useState(-1);

  useEffect(() => {
    setL(getLoc()); setNow(new Date());
    try { setAlarm(localStorage.getItem('huda_alarm') === '1'); const o = localStorage.getItem('huda_hijri_off'); if (o) setOff(parseInt(o, 10)); } catch {}
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const base = now || new Date();
  const day = useMemo(() => computeDay(base, loc.lat, loc.lng, 6, DEFAULT_ADJUST), [base.toDateString(), loc]); // eslint-disable-line
  const secs = now ? now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() : 0;
  const order = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
  const nextKey = order.find((k) => (day as any)[k] * 60 > secs) || 'fajr';
  const nextSec = ((day as any)[nextKey] * 60 - secs + 86400) % 86400 || 0;
  const hj = calendarLines(islamicDay(base, loc.lat, loc.lng), off);
  const cal = { ...calendarLines(base, off), hijriBn: hj.hijriBn, ar: hj.ar };
  const fr = forbiddenRanges(day);

  const mdate = new Date(base.getFullYear(), base.getMonth() + month, 1);
  const dim = new Date(mdate.getFullYear(), mdate.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: dim }, (_, i) => {
    const d = new Date(mdate.getFullYear(), mdate.getMonth(), i + 1);
    return { d, t: computeDay(d, loc.lat, loc.lng, 6, DEFAULT_ADJUST), c: calendarLines(d, off) };
  });

  const pickDivision = (name: string) => {
    const dv = DIVISIONS.find((x) => x.name === name)!;
    const l = { lat: dv.lat, lng: dv.lng, name: dv.name }; setLoc(l); setL(l);
  };
  const useGps = async () => { setMsg('লোকেশন খোঁজা হচ্ছে…'); const l = await detectLoc(); if (l) { setL(l); setMsg(''); } else setMsg('লোকেশন পাওয়া যায়নি — অনুমতি দিন বা বিভাগ বাছুন'); };

  const schedule = async (on: boolean) => {
    const cap = (window as any).Capacitor;
    const LN = cap?.Plugins?.LocalNotifications;
    if (!LN) { setMsg('নামাজের অ্যালার্ম শুধু অ্যাপে চলে (APK)'); return; }
    try {
      if (!on) {
        const pend = await LN.getPending(); if (pend?.notifications?.length) await LN.cancel({ notifications: pend.notifications.map((n: any) => ({ id: n.id })) });
        localStorage.setItem('huda_alarm', '0'); setAlarm(false); setMsg('অ্যালার্ম বন্ধ'); return;
      }
      const perm = await LN.requestPermissions(); if (perm?.display !== 'granted') { setMsg('নোটিফিকেশনের অনুমতি দিন'); return; }
      const list: any[] = []; let id = 1;
      for (let i = 0; i < 7; i++) {
        const d = new Date(); d.setDate(d.getDate() + i);
        const t = computeDay(d, loc.lat, loc.lng, 6, DEFAULT_ADJUST);
        for (const k of ALARM_KEYS) {
          const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0); at.setMinutes((t as any)[k]);
          if (at.getTime() > Date.now()) list.push({ id: id++, title: `${NAMES[k]}-এর ওয়াক্ত হয়েছে`, body: `${loc.name} • ${fmt((t as any)[k])}`, schedule: { at, allowWhileIdle: true } });
        }
      }
      await LN.schedule({ notifications: list });
      localStorage.setItem('huda_alarm', '1'); setAlarm(true); setMsg('আগামী ৭ দিনের অ্যালার্ম সেট হয়েছে (অ্যাপ খুললে নবায়ন হবে)');
    } catch { setMsg('অ্যালার্ম সেট করা যায়নি'); }
  };
  // অ্যালার্ম চালু থাকলে অ্যাপ খোলার সময় নতুন করে ৭ দিনের জন্য সাজানো
  useEffect(() => { if (alarm) schedule(true); /* eslint-disable-next-line */ }, [alarm, loc.name]);

  const hh = Math.floor(nextSec / 3600), mm = Math.floor((nextSec % 3600) / 60), ss = nextSec % 60;
  const p2 = (n: number) => bn(String(n).padStart(2, '0'));

  return (
    <div className="min-h-screen bg-[#001a1a] text-white font-bengali">
      <Navbar showHome={true} />
      <main className="max-w-xl mx-auto px-4 pt-20 pb-24 space-y-4">
        <Link href="/" className="inline-flex p-2 bg-white/10 rounded-full"><ChevronLeft size={18} /></Link>

        <section className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center space-y-1">
          <p className="font-bold">{cal.bn}</p>
          <p className="text-cyan-200 text-sm">{cal.hijriBn} <span className="text-white/40 text-xs">(বাংলাদেশের চাঁদ দেখা অনুযায়ী ±১ দিন হতে পারে)</span></p>
          <p className="text-white/70 text-sm" dir="ltr">{cal.en}</p>
          <p className="text-white/70" dir="rtl" style={{ fontFamily: 'serif' }}>{cal.ar}</p>
        </section>

        <section className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="flex items-center gap-1 text-emerald-300"><MapPin size={14} /> {loc.name}</span>
            <button onClick={useGps} className="text-cyan-300 text-xs underline">আমার অবস্থান ব্যবহার করুন</button>
          </div>
          <select value={DIVISIONS.some((d) => d.name === loc.name) ? loc.name : ''} onChange={(e) => e.target.value && pickDivision(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-sm mb-3">
            <option value="">বিভাগ/শহর বাছুন</option>
            {DIVISIONS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
          </select>
          <p className="text-center text-white/60 text-xs">পরবর্তী ওয়াক্ত: <b className="text-white">{NAMES[nextKey]}</b> • বাকি <b className="text-cyan-300">{p2(hh)}:{p2(mm)}:{p2(ss)}</b></p>
          <div className="mt-3 divide-y divide-white/5">
            {ROWS.map(([k, n]) => (
              <div key={k} className={`flex justify-between py-2 px-2 rounded ${k === nextKey || (k === 'maghrib' && nextKey === 'maghrib') ? 'bg-emerald-500/20 font-bold' : ''}`}>
                <span>{n}</span><span>{ampmBn((day as any)[k])} {fmt((day as any)[k])}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[12px] text-red-300/90 space-y-0.5">
            <p className="font-bold">নামাজ পড়া নিষিদ্ধ সময়:</p>
            {fr.map((r) => <p key={r.key}>{r.name}: {fmt(r.start)} – {fmt(r.end)}</p>)}
          </div>
          <button onClick={() => schedule(!alarm)} className={`mt-3 w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 ${alarm ? 'bg-amber-500/30 text-amber-200' : 'bg-emerald-600'}`}>
            {alarm ? <><BellOff size={16} /> নামাজের অ্যালার্ম বন্ধ করুন</> : <><Bell size={16} /> নামাজের অ্যালার্ম চালু করুন</>}
          </button>
          {msg && <p className="text-xs text-amber-200 mt-2 text-center">{msg}</p>}
        </section>

        <section className="bg-white/5 border border-white/10 rounded-2xl p-3">
          <div className="flex items-center justify-between mb-2">
            <button onClick={() => setMonth(month - 1)} className="px-3 py-1 bg-white/10 rounded-lg">‹</button>
            <h3 className="font-bold text-sm">{bn(mdate.getFullYear())} সালের {['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'][mdate.getMonth()]}</h3>
            <button onClick={() => setMonth(month + 1)} className="px-3 py-1 bg-white/10 rounded-lg">›</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-center min-w-[520px]">
              <thead className="text-white/50"><tr><th className="p-1">তারিখ</th><th>হিজরি</th><th>সেহরি</th><th>ফজর</th><th>সূর্যোদয়</th><th>যোহর</th><th>আসর</th><th>মাগরিব</th><th>ইশা</th></tr></thead>
              <tbody>
                {days.map(({ d, t, c }) => {
                  const today = now && d.toDateString() === now.toDateString();
                  return (
                    <tr key={d.getDate()} className={`border-t border-white/5 ${today ? 'bg-emerald-500/20 font-bold' : ''} ${d.getDay() === 5 ? 'text-amber-200' : ''}`}>
                      <td className="p-1 whitespace-nowrap">{bn(d.getDate())} {['রবি','সোম','মঙ্গল','বুধ','বৃহ','শুক্র','শনি'][d.getDay()]}</td>
                      <td className="whitespace-nowrap">{c.hijri ? `${bn(c.hijri.day)}/${bn(c.hijri.month)}` : ''}</td>
                      <td>{fmt(t.sehri)}</td><td>{fmt(t.fajr)}</td><td>{fmt(t.sunrise)}</td><td>{fmt(t.dhuhr)}</td><td>{fmt(t.asr)}</td><td>{fmt(t.maghrib)}</td><td>{fmt(t.isha)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <p className="text-[11px] text-white/40 leading-relaxed text-center">
          সময়গুলো অ্যাপের ভেতরেই গণনা হয় (ইন্টারনেট ছাড়াও চলে)। ইসলামিক ফাউন্ডেশনের ঢাকা সারণির সাথে মিলিয়ে ঠিক করা হয়েছে; ১-২ মিনিট পার্থক্য হতে পারে। সতর্কতার জন্য স্থানীয় মসজিদের সময়সূচি দেখে নিন। হিজরি তারিখ বাংলাদেশের চাঁদ দেখার সিদ্ধান্তের উপর নির্ভরশীল।
        </p>
      </main>
    </div>
  );
}
void BN_MONTHS;
