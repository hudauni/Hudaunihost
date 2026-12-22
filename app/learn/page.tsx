import { Suspense } from 'react';
import LearnClient from './LearnClient';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#001a1a]" />}>
      <LearnClient />
    </Suspense>
  );
}
