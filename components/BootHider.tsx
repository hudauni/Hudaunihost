"use client";
import { useEffect } from 'react';

// পেজ লোড শেষ হলে শুরুর "লোড হচ্ছে" পর্দা সরিয়ে দেয় (পর্দাটি layout.tsx-এ HTML হিসেবে আছে)
export default function BootHider() {
  useEffect(() => {
    const b = document.getElementById('huda-boot');
    if (!b) return;
    b.style.opacity = '0';
    const t = setTimeout(() => { b.style.display = 'none'; }, 350);
    return () => clearTimeout(t);
  }, []);
  return null;
}
