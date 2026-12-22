import React from 'react';
import { LOADER_CSS, LOADER_MARKUP } from '@/lib/loaderCss';

// সব পাতার "লোড হচ্ছে" চিহ্ন — শুরুর পর্দার (layout.tsx) মতোই বিলাসবহুল চলমান অ্যানিমেশন
export default function HudaSpinner({ className = '' }: { className?: string }) {
  return (
    <div className={className}>
      <style dangerouslySetInnerHTML={{ __html: LOADER_CSS }} />
      <div dangerouslySetInnerHTML={{ __html: LOADER_MARKUP }} />
    </div>
  );
}
