"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface YouTubePlayerProps {
  videoId: string;
  startSeconds?: number;
  autoplay?: boolean;
  onProgress?: (seconds: number) => void;
  onComplete?: () => void;
  allowSeek?: boolean; // ডিফল্ট false: সামনে এগিয়ে (ফরওয়ার্ড) সিক করা যাবে না
  keepAwake?: boolean; // ডিফল্ট true: চলার সময় স্ক্রিন জাগ্রত
  cloudSync?: boolean; // ডিফল্ট true: লগইন থাকলে দেখার অবস্থান Firebase-এ সেভ (ডিভাইস বদলালেও রিজিউম)
}

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
    YT: any;
  }
}

const awake = async (on: boolean) => {
  try {
    const KA = (window as any).Capacitor?.Plugins?.KeepAwake;
    if (KA) { on ? await KA.keepAwake() : await KA.allowSleep(); return; }
    const w: any = (navigator as any);
    if (on && w.wakeLock) { (window as any).__hudaLock = await w.wakeLock.request('screen'); }
    else if (!on && (window as any).__hudaLock) { await (window as any).__hudaLock.release(); (window as any).__hudaLock = null; }
  } catch {}
};

export default function YouTubePlayer({ videoId, startSeconds = 0, autoplay = false, onProgress, onComplete, allowSeek = false, keepAwake = true, cloudSync = true }: YouTubePlayerProps) {
  const { user } = useAuth();
  const uid = user?.uid || null;
  const cloudPosRef = useRef(0);
  const lastCloudSaveRef = useRef(0);
  const endedRef = useRef(false);
  const savePos = useCallback((sec: number, force = false) => {
    if (!cloudSync || !uid || !videoId) return;
    const now = Date.now();
    if (!force && now - lastCloudSaveRef.current < 15000) return;
    lastCloudSaveRef.current = now;
    setDoc(doc(db, 'userProgress', uid), { videoPos: { [videoId.trim()]: { s: Math.floor(sec), t: now } } }, { merge: true }).catch(() => {});
  }, [cloudSync, uid, videoId]);
  const playerRef = useRef<any>(null);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  onProgressRef.current = onProgress;
  onCompleteRef.current = onComplete;
  const lastTickRef = useRef({ p: 0, w: Date.now() });
  const [playing, setPlaying] = useState(false);
  const [curT, setCurT] = useState(0);
  const [durT, setDurT] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const maxTimeWatchedRef = useRef(startSeconds);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load saved progress from localStorage
  const getInitialStartTime = useCallback(() => {
    try {
      const savedProgress = localStorage.getItem(`yt_progress_${videoId}`);
      if (savedProgress) {
        const parsed = parseFloat(savedProgress);
        // If saved progress is more than startSeconds and not near the end (let's say 2 seconds buffer)
        // We don't have the duration yet, but we can at least return the saved time
        return Math.max(startSeconds, parsed, cloudPosRef.current);
      }
    } catch (e) {
      console.error("Error reading progress from localStorage", e);
    }
    return Math.max(startSeconds, cloudPosRef.current);
  }, [videoId, startSeconds]);

  const startTracking = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      if (playerRef.current && playerRef.current.getCurrentTime) {
        try {
          const currentTime = playerRef.current.getCurrentTime();

          // সামনে এগিয়ে সিক ব্লক: দেখা সর্বোচ্চ সময়ের চেয়ে ২.৫ সেকেন্ডের বেশি সামনে গেলে ফিরিয়ে আনা হবে
          if (!allowSeek && currentTime > maxTimeWatchedRef.current + 2.5) {
            playerRef.current.seekTo(maxTimeWatchedRef.current, true);
            return;
          }
          if (currentTime > maxTimeWatchedRef.current) maxTimeWatchedRef.current = currentTime;
          lastTickRef.current = { p: currentTime, w: Date.now() };
          setCurT(currentTime);
          const d = playerRef.current.getDuration?.() || 0;
          if (d) setDurT(d);

          // Save progress every second
          if (currentTime > 0) {
            localStorage.setItem(`yt_progress_${videoId}`, currentTime.toString());
            localStorage.setItem(`yt_max_${videoId}`, String(maxTimeWatchedRef.current));
          }

          savePos(currentTime);
          onProgressRef.current?.(currentTime);
        } catch (e) {}
      }
    }, 500);
  }, [videoId, allowSeek, savePos]);

  const initPlayer = useCallback(() => {
    if (!containerRef.current || !videoId || !window.YT || !window.YT.Player) return;

    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch (e) {}
    }

    containerRef.current.innerHTML = '';
    const playerDiv = document.createElement('div');
    containerRef.current.appendChild(playerDiv);

    const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : '';
    const startTime = getInitialStartTime();
    let mx = startTime; try { mx = Math.max(startTime, parseFloat(localStorage.getItem(`yt_max_${videoId}`) || '0') || 0); } catch {}
    maxTimeWatchedRef.current = mx;

    playerRef.current = new window.YT.Player(playerDiv, {
      videoId: videoId.trim(),
      width: '100%',
      height: '100%',
      host: 'https://www.youtube-nocookie.com',
      playerVars: {
        autoplay: autoplay ? 1 : 0,
        controls: 0, // নিজস্ব কন্ট্রোল (শুধু চালু/বিরতি) — ইউটিউবের টাইমলাইন নেই, তাই টেনে এগোনো যাবে না
        fs: 0,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        iv_load_policy: 3,
        start: Math.floor(startTime),
        origin: origin,
        enablejsapi: 1,
        disablekb: 1,
      },
      events: {
        onReady: (event: any) => {
          event.target.unMute();
          event.target.setVolume(100);

          if (autoplay) {
            event.target.playVideo();

            // Check if browser blocked it, then fallback to muted
            setTimeout(() => {
              if (event.target.getPlayerState() !== 1 && event.target.getPlayerState() !== 3) {
                event.target.mute();
                event.target.playVideo();
              }
            }, 1200);
          }
          startTracking();
        },
        onStateChange: (event: any) => {
          // If user manually plays or browser allows, try to unmute
          setPlaying(event.data === window.YT.PlayerState.PLAYING || event.data === window.YT.PlayerState.BUFFERING);
          if (event.data === window.YT.PlayerState.PAUSED) { try { savePos(event.target.getCurrentTime(), true); } catch {} }
          if (keepAwake) awake(event.data === window.YT.PlayerState.PLAYING || event.data === window.YT.PlayerState.BUFFERING);
          if (event.data === window.YT.PlayerState.PLAYING) {
            // Some browsers allow unmuting after the first interaction
            if (event.target.isMuted()) {
              event.target.unMute();
              event.target.setVolume(100);
            }
          }
          if (event.data === window.YT.PlayerState.ENDED) {
            // শেষে টেনে নিয়ে গেলে ভিডিও 'শেষ' ধরা হবে না: প্রকৃত দেখা অবস্থান দিয়ে যাচাই
            const dur = (event.target.getDuration && event.target.getDuration()) || 0;
            const el = (Date.now() - lastTickRef.current.w) / 1000;
            const expected = Math.max(maxTimeWatchedRef.current, lastTickRef.current.p + el * 2);
            if (!allowSeek && dur > 30 && expected < dur - 10) {
              try { event.target.seekTo(maxTimeWatchedRef.current, true); event.target.playVideo(); } catch {}
              return;
            }
            localStorage.removeItem(`yt_progress_${videoId}`); localStorage.removeItem(`yt_max_${videoId}`);
            endedRef.current = true;
            savePos(0, true);
            onCompleteRef.current?.();
          }
        },
        onError: (e: any) => {
          console.error("YouTube Player Error Code:", e.data);
          if (e.data === 150 || e.data === 101) {
            setError("এই ভিডিওটি ইউটিউব থেকে সরাসরি দেখার অনুমতি নেই।");
          } else {
            setError("ভিডিও লোড হতে সমস্যা হচ্ছে।");
          }
        }
      }
    });
  }, [videoId, startSeconds, startTracking]);

  useEffect(() => {
    setError(null);

    const loadVideo = () => {
      if (window.YT && window.YT.Player) {
        initPlayer();
      } else {
        if (!document.getElementById('youtube-sdk')) {
          const tag = document.createElement('script');
          tag.id = 'youtube-sdk';
          tag.src = "https://www.youtube.com/iframe_api";
          const firstScriptTag = document.getElementsByTagName('script')[0];
          firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
        }

        const prevOnReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          if (prevOnReady) prevOnReady();
          initPlayer();
        };
      }
    };

    // লগইন থাকলে আগে Firebase থেকে শেষ দেখার অবস্থান আনা (সর্বোচ্চ ২.৫ সেকেন্ড অপেক্ষা), তারপর প্লেয়ার চালু
    let cancelled = false;
    cloudPosRef.current = 0; endedRef.current = false;
    if (cloudSync && uid && videoId) {
      const timeout = new Promise<void>((r) => setTimeout(r, 2500));
      const fetchPos = getDoc(doc(db, 'userProgress', uid)).then((snap) => {
        const v: any = snap.exists() ? (snap.data() as any)?.videoPos?.[videoId.trim()] : null;
        if (v && typeof v.s === 'number') cloudPosRef.current = v.s;
      }).catch(() => {});
      Promise.race([fetchPos, timeout]).then(() => { if (!cancelled) loadVideo(); });
    } else {
      loadVideo();
    }

    return () => {
      cancelled = true;
      try { if (!endedRef.current && playerRef.current?.getCurrentTime) savePos(playerRef.current.getCurrentTime(), true); } catch {}
      if (timerRef.current) clearInterval(timerRef.current);
      awake(false);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch (e) {}
      }
    };
  }, [videoId, initPlayer, startSeconds, uid, cloudSync, savePos]);

  const toggle = () => {
    const pl = playerRef.current;
    if (!pl || !pl.getPlayerState) return;
    try {
      const st = pl.getPlayerState();
      if (st === 1 || st === 3) pl.pauseVideo(); else pl.playVideo();
    } catch {}
  };
  const back10 = () => {
    const pl = playerRef.current;
    if (!pl || !pl.getCurrentTime) return;
    try { pl.seekTo(Math.max(0, pl.getCurrentTime() - 10), true); } catch {}
  };
  const mmss = (t: number) => { const x = Math.max(0, Math.floor(t)); const m = Math.floor(x / 60), sc = x % 60; return `${m}:${String(sc).padStart(2, '0')}`; };
  const pct = durT > 0 ? Math.min(100, (curT / durT) * 100) : 0;

  return (
    <div className="w-full aspect-video rounded-3xl overflow-hidden bg-black shadow-2xl border border-white/10 relative group">
      <div ref={containerRef} className="w-full h-full"></div>

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#001a1a] p-10 text-center z-20">
          <p className="text-red-400 font-bold font-bengali text-lg">{error}</p>
        </div>
      )}

      {/* মাঝের অংশ: ট্যাপে চালু/বিরতি (ইউটিউবের ভেতরে কোনো ক্লিক পৌঁছায় না) */}
      <div className="absolute inset-0 z-[5] cursor-pointer" onClick={toggle}>
        {!playing && !error && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/55 border border-white/20 flex items-center justify-center"><Play size={30} className="text-white ml-1" /></div>
          </div>
        )}
      </div>

      {/* --- RESPONSIVE OVERLAYS --- */}
      {/* Top Protection - Increased to cover title area better */}
      <div className="absolute top-0 left-0 right-0 h-[32%] z-10 bg-transparent pointer-events-auto cursor-default" onClick={toggle}></div>

      {/* Bottom Protection - Increased to 20% */}
      <div className="absolute bottom-0 left-0 right-0 h-[20%] z-10 bg-transparent pointer-events-auto cursor-default" onClick={toggle}></div>

      {/* Right Protection */}
      <div className="absolute top-[35%] bottom-[20%] right-0 w-[25%] z-10 bg-transparent pointer-events-auto cursor-default" onClick={toggle}></div>

      {/* Left Protection - 18% */}
      <div className="absolute top-[35%] bottom-[20%] left-0 w-[18%] z-10 bg-transparent pointer-events-auto cursor-default" onClick={toggle}></div>

      {/* নিচের নিজস্ব কন্ট্রোল বার: চালু/বিরতি ও অগ্রগতি (টেনে সরানো যায় না) */}
      <div className="absolute bottom-0 left-0 right-0 z-20 flex items-center gap-3 px-3 py-2 bg-gradient-to-t from-black/85 to-transparent">
        <button type="button" onClick={toggle} aria-label={playing ? 'বিরতি' : 'চালু'} className="w-9 h-9 shrink-0 rounded-full bg-white/15 flex items-center justify-center active:scale-90 transition-all">
          {playing ? <Pause size={18} className="text-white" /> : <Play size={18} className="text-white ml-0.5" />}
        </button>
        <button type="button" onClick={back10} aria-label="১০ সেকেন্ড পিছনে" className="h-9 shrink-0 rounded-full bg-white/15 px-2.5 flex items-center gap-1 active:scale-90 transition-all">
          <RotateCcw size={15} className="text-white" /><span className="text-[11px] font-bold text-white">১০</span>
        </button>
        <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden pointer-events-none">
          <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-[11px] text-white/80 font-semibold tabular-nums pointer-events-none">{mmss(curT)}{durT ? ` / ${mmss(durT)}` : ''}</span>
      </div>
    </div>
  );
}
