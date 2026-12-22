"use client";

import React, { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

import HudaSpinner from '@/components/HudaSpinner';
export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && !loading) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#001a1a] flex items-center justify-center">
        <HudaSpinner />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center bg-no-repeat overflow-hidden"
      style={{
        backgroundImage: "url('/images/mainimg.webp')",
        backgroundSize: "100% 100%",
        backgroundPosition: "center",
        backgroundColor: "#002b2b"
      }}
    >
      <div className="w-full max-w-[320px] flex flex-col items-center space-y-10 p-8">

        <div className="text-center space-y-4">
          <div className="relative h-20 w-48 mx-auto">
            <img
              src="/images/logo.png"
              alt="Huda Uni Logo"
              className="h-full w-full object-contain drop-shadow-2xl"
            />
          </div>
          <p className="text-white/60 text-xs uppercase tracking-[0.2em] font-bold">Islamic Education System</p>
        </div>

        <div className="flex flex-col items-center space-y-6 w-full">
          <button
            onClick={login}
            className="w-[240px] py-3.5 px-4 bg-white text-black rounded-2xl flex items-center justify-center gap-2.5 font-bold transition-all active:scale-95 hover:bg-white/90 shadow-[0_10px_30px_rgba(0,0,0,0.3)] text-sm"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-4 h-4" />
            Continue with Google
          </button>

          <p className="text-white/60 text-[12px] text-center px-4 leading-relaxed font-bengali font-medium drop-shadow-md">
            By logging in, you agree to our Terms and Conditions and Privacy Policy.
          </p>
        </div>

      </div>
    </div>
  );
}
