"use client";

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Play, Loader2, User, Zap, Bell, FileText, X, Info, Circle, CircleDot } from 'lucide-react';
import Navbar from '@/components/Navbar';
import AssociateId from '@/components/AssociateId';
import NoticeTicker from '@/components/NoticeTicker';
import CalendarBar from '@/components/CalendarBar';
import CountdownBar from '@/components/CountdownBar';
import HomeSnapshot from '@/components/HomeSnapshot';
import MembershipProgress from '@/components/MembershipProgress';
import HomeVideoFeed from '@/components/HomeVideoFeed';
import ShareAppButton from '@/components/ShareAppButton';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { doc, getDoc, collection, query, orderBy, getDocs, where, onSnapshot } from 'firebase/firestore';
import { getCache, setCache } from '@/lib/cache';
import { SIDE_ICONS, DEFAULT_SIDE, mergeSide, mergeQuick, SideConfig, SideBtn } from '@/lib/sideButtons';

import HudaSpinner from '@/components/HudaSpinner';
// Lazy load heavy components
const PrayerTimeCircle = dynamic(() => import('@/components/PrayerTimeCircle'), {
  ssr: false,
  loading: () => <div className="w-[150px] h-[150px] rounded-full bg-white/5 animate-pulse flex items-center justify-center text-[10px] text-white/20">Loading Times...</div>
});

// ভেতরের লিংকের শেষে / বসায়; ?id= বা # থাকলে কিংবা বাইরের লিংক হলে যেমন আছে তেমন রাখে
const withSlash = (h: string) => (/^https?:\/\/|[?#]/i.test(h) || h.endsWith('/') ? h : `${h}/`);

// /shirq এবং বাইরের (https) লিংক সাধারণ লিংক হিসেবে পুরো পেজ লোড করে খুলবে
function MenuLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  if (/^https?:\/\//i.test(href)) {
    return <a href={href} className={className}>{children}</a>;
  }
  // শির্ক ডিটেক্টর ও রিপোর্ট এখন মূল সাইটের ভেতরের পেজ; পুরনো লিংক থাকলেও নতুন পেজে যাবে
  let to = href;
  if (/^\/shirq\/report\/?$/.test(to)) to = '/shirq-app/report/';
  else if (/^\/shirq\/?$/.test(to)) to = '/shirq-app/';
  return <Link href={to} className={className}>{children}</Link>;
}

// প্রেয়ার সার্কেলের পাশের ছোট গোল বোতাম (নাম নিচে)
function SideRoundButton({ b }: { b: SideBtn }) {
  const cls = "w-[56px] flex flex-col items-center select-none";
  if (!b.label.trim() && !b.href.trim()) return <div className={cls} />;
  const Icon = (SIDE_ICONS[b.icon] || SIDE_ICONS.star).Icon;
  const href = b.href.trim();
  const inner = (
    <>
      <span className="btn3d w-[48px] h-[48px] rounded-full flex items-center justify-center">
        <Icon size={21} className="text-amber-200 drop-shadow" />
      </span>
      <span className="mt-1.5 text-[10.5px] leading-tight font-bold text-amber-100/90 font-bengali text-center w-full break-words">{b.label}</span>
    </>
  );
  if (!href) return <div className={cls}>{inner}</div>;
  return <MenuLink href={withSlash(href)} className={cls}>{inner}</MenuLink>;
}

function HomeLogo({ url, cls, textCls, accent }: { url: string | null; cls: string; textCls: string; accent: string }) {
  const [stage, setStage] = useState(0); // 0: সংরক্ষিত লিংক, 1: অ্যাপের নিজস্ব লোগো, 2: লেখা
  useEffect(() => { setStage(0); }, [url]);
  const src = stage === 0 ? url : stage === 1 ? '/images/logo.png' : null;
  if (!src) {
    return (
      <h1 className={textCls} style={{ fontFamily: 'serif' }}>Huda <span className={accent}>Uni</span></h1>
    );
  }
  return <img src={src} alt="Logo" className={cls} onError={() => setStage((x) => x + 1)} />;
}

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const { user, userData, loading: authLoading } = useAuth();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [side, setSide] = useState<SideConfig>(DEFAULT_SIDE);
  const [quick, setQuick] = useState<SideBtn[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [isDesktop, setIsDesktop] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (!user) return;

    // Listen for unread notifications
    const q = query(
      collection(db, "notifications"),
      where("recipientId", "in", [user.uid, "all"])
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const lastRead = userData?.lastReadNotifications?.toDate() || new Date(0);

      const unread = snapshot.docs.filter(doc => {
        const data = doc.data();
        const createdAt = data.createdAt?.toDate();
        return createdAt > lastRead;
      });

      setUnreadCount(unread.length);
    });

    return () => unsubscribe();
  }, [user, userData]);

  useEffect(() => {
    setMounted(true);
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  // সার্কেলের পাশের বোতাম: আগের জমানো কপি দেখিয়ে পরে নতুন আনে
  useEffect(() => {
    if (!user) return;
    try {
      const c = localStorage.getItem('huda_side');
      if (c) setSide(mergeSide(JSON.parse(c)));
    } catch (e) {}
    try {
      const q = localStorage.getItem('huda_quick');
      if (q) setQuick(mergeQuick(JSON.parse(q)));
    } catch (e) {}
    getDoc(doc(db, 'settings', 'quickButtons')).then((sn) => {
      const d = sn.exists() ? sn.data() : { items: [] };
      setQuick(mergeQuick(d));
      try { localStorage.setItem('huda_quick', JSON.stringify(d)); } catch (e) {}
    }).catch(() => {});
    getDoc(doc(db, 'settings', 'sideButtons')).then((sn) => {
      if (sn.exists()) {
        setSide(mergeSide(sn.data()));
        try { localStorage.setItem('huda_side', JSON.stringify(sn.data())); } catch (e) {}
      }
    }).catch(() => {});
  }, [user]);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;

      const cachedLogo = getCache('logoUrl');
      const cachedMenu = getCache('homeMenu');

      if (cachedLogo) setLogoUrl(cachedLogo);
      if (cachedMenu) setMenuItems(cachedMenu);

      if (cachedLogo && cachedMenu) {
        setDataLoading(false);
      }

      try {
        const [settingsSnap, menuSnap] = await Promise.all([
          getDoc(doc(db, "settings", "general")),
          getDocs(query(collection(db, "homeMenu"), orderBy("order", "asc")))
        ]);

        const fetchedLogo = settingsSnap.exists() ? settingsSnap.data().logoUrl : null;
        const fetchedMenu = menuSnap.docs.map(d => ({ id: d.id, ...d.data() }));

        setLogoUrl(fetchedLogo);
        setMenuItems(fetchedMenu);

        setCache('logoUrl', fetchedLogo);
        setCache('homeMenu', fetchedMenu);

      } catch (e) {
        console.error("Error fetching homepage data:", e);
      } finally {
        setDataLoading(false);
      }
    }

    if (!authLoading && user) {
      fetchData();
    }
  }, [user, authLoading]);

  if (!mounted || authLoading || (dataLoading && menuItems.length === 0)) {
    return (
      <div className="min-h-screen bg-[#001a1a] flex items-center justify-center">
        <HudaSpinner />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div id="huda-home-root" className="min-h-screen w-full bg-[#001a1a] flex flex-col font-sans" suppressHydrationWarning>
      <HomeSnapshot />
      <Navbar />

      <main className="relative flex-1 w-full flex flex-col items-center lg:pt-[73px]">

        {/* --- MOBILE VERSION --- */}
        <div className="lg:hidden fixed inset-0 z-0 bg-[#001a1a]">
          <div
            className="absolute inset-0 bg-no-repeat bg-cover bg-center"
            style={{
              backgroundImage: "url('/images/homebg.webp')",
              backgroundSize: "100% 100%"
            }}
          ></div>
        </div>

        <div className="lg:hidden relative z-10 w-full h-screen overflow-hidden">
          {/* Header Action Buttons Wrapper - Fixed to stay at top */}
          <div className="fixed top-6 left-6 flex items-center z-50">
            {/* Notification Icon — বাম কোণায়, স্বচ্ছ কাচের মতো */}
            <Link
              href="/notifications"
              className="btn3d relative p-3 rounded-full"
            >
              <Bell size={20} className="text-amber-200" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-black animate-pulse"></span>
              )}
            </Link>
          </div>
          <div className="fixed top-6 right-6 flex items-center z-50">
            {/* Profile Icon — স্বচ্ছ, কোনো ছবি/ইমোজি নেই */}
            <Link
              href="/profile"
              className="btn3d p-3 rounded-full"
            >
              <CircleDot size={20} className="text-amber-200" />
            </Link>
          </div>

          {/* Scrollable Content Area with Vanish Effect */}
          <div
            className="absolute inset-0 overflow-y-auto overflow-x-hidden custom-scrollbar pt-[138px] pb-24"
          >
            <div className="w-full max-w-[360px] mx-auto flex flex-col items-center px-4">
              <div className="flex flex-col items-center text-center space-y-1 w-full">
                <div className="mt-3 flex flex-col items-center gap-0.5 font-bengali">
                  <span className="text-amber-200/90 text-[13px] font-medium">আসসালামু আলাইকুম</span>
                  <span className="text-white text-[20px] font-black leading-tight">{userData?.displayName || user?.displayName || user?.email?.split('@')[0]}</span>
                  <span className="text-white/85 text-[13px] font-medium">অ্যাসোসিয়েট আইডি - <AssociateId className="text-cyan-300 font-bold" /></span>
                </div>
                <NoticeTicker />
              </div>

              {/* CONTENT AREA */}
              <div className="w-full flex flex-col items-center">
                <div className="mb-1 shrink-0 w-full flex items-start justify-between">
                  <div className="pt-[10px] translate-x-[12px]"><SideRoundButton b={side.left} /></div>
                  <PrayerTimeCircle size={216} />
                  <div className="pt-[10px] -translate-x-[12px]"><SideRoundButton b={side.right} /></div>
                </div>
                <CalendarBar />
                <CountdownBar />
                {quick.length > 0 && (
                  <div className="w-full max-w-[256px] mx-auto grid grid-cols-4 gap-y-3 mt-3 justify-items-center">
                    {quick.map((b, i) => <SideRoundButton key={i} b={b} />)}
                  </div>
                )}

                <div className="flex flex-col items-center space-y-3 w-full mt-2">
                  {menuItems.map((item) => {
                    const isHierarchy = item.type === 'hierarchy';
                    const href = isHierarchy ? `/explore/category/?id=${item.id}` : withSlash(item.href);
                    return (
                      <MenuLink
                        key={item.id}
                        href={href}
                        className="btn3d relative w-full max-w-[320px] py-3 px-6 rounded-full flex items-center justify-between flex-shrink-0"
                      >
                        <span className="text-white text-[14px] font-bold tracking-wide flex-1 text-center font-bengali">{item.title}</span>
                      </MenuLink>
                    );
                  })}

                  <ShareAppButton />
                </div>
                <MembershipProgress showNext={false} />
                <HomeVideoFeed />
              </div>
            </div>
          </div>
        </div>

        {/* --- DESKTOP VERSION --- */}
        <div
          className="hidden lg:flex w-full min-h-[calc(100vh-73px)] relative bg-no-repeat bg-cover bg-center overflow-hidden"
          style={{ backgroundImage: "url('/images/mainimg.webp')" }}
        >
          <div className="absolute inset-0 bg-[#001a1a]/80 backdrop-blur-sm opacity-90"></div>
          <div className="absolute inset-0 opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #10b981 1px, transparent 0)', backgroundSize: '30px 30px' }}></div>

          <div
            className="relative z-10 w-full max-7-xl mx-auto flex items-center justify-between px-20 h-full overflow-y-auto custom-scrollbar"
          >
            <div className="flex flex-col space-y-12 animate-in fade-in slide-in-from-left-8 duration-1000">
              <div className="space-y-4">
                <div className="relative h-32 w-64 mb-4 flex items-center">
                  <HomeLogo url={logoUrl} cls="h-full w-full object-contain drop-shadow-2xl" textCls="text-8xl font-black text-white italic tracking-tighter" accent="text-emerald-400" />
                </div>
                <p className="text-emerald-100/40 text-xl tracking-[0.4em] uppercase font-light">International Islamic Uni System</p>
                <div className="flex items-center space-x-8">
                  <div className="inline-flex flex-col px-6 py-3 bg-white/5 border border-white/10 rounded-3xl backdrop-blur-md text-center text-white">
                    <p className="text-white/60 text-sm font-medium font-bengali mb-1">স্বাগতম, {userData?.displayName}</p>
                    <p className="text-white/40 text-xs font-medium uppercase tracking-widest border-t border-white/10 pt-2">ID: <AssociateId className="text-emerald-400 font-bold ml-2" /></p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-4 backdrop-blur-md shadow-2xl"><PrayerTimeCircle size={140} /></div>
                </div>
                <div className="w-[420px] space-y-3"><NoticeTicker /><CalendarBar /><CountdownBar /></div>
              </div>
            </div>

            <div className="flex flex-col w-[480px] h-[650px] py-10">
              <h3 className="text-white/40 text-xs font-bold uppercase tracking-[0.3em] mb-6 pl-4 border-l-2 border-emerald-500 flex-shrink-0">Academic Navigation</h3>
              <div className="flex flex-col space-y-4 overflow-y-auto pr-6 custom-scrollbar pb-10">
                {menuItems.map((item) => (
                  <MenuLink
                    key={item.id}
                    href={withSlash(item.href)}
                    className="group relative w-full py-5 px-8 bg-white/[0.05] backdrop-blur-3xl rounded-full flex items-center justify-center transition-all duration-300 border border-white/10 shadow-2xl hover:bg-white/[0.08] hover:translate-x-2 flex-shrink-0"
                  >
                    <span className="text-white text-xl font-bold tracking-wide group-hover:text-emerald-400 transition-colors font-bengali">{item.title}</span>
                  </MenuLink>
                ))}

                <div className="pt-6"><MembershipProgress showNext={false} /></div>
                <HomeVideoFeed />
                <div className="pt-2 flex justify-center"><ShareAppButton /></div>
              </div>
            </div>
          </div>
        </div>
      </main>

    </div>
  );
}
