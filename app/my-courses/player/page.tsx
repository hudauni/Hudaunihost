import CoursePlayerClient from './CoursePlayerClient';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';

import HudaSpinner from '@/components/HudaSpinner';
export default function Page() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#001a1a] flex items-center justify-center">
        <HudaSpinner />
      </div>
    }>
      <CoursePlayerClient />
    </Suspense>
  );
}
