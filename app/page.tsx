'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { HomeLandingPage } from '@/components/HomeLandingPage';

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      router.replace('/game-play?autostart=1');
    }
  }, [router]);

  return <HomeLandingPage />;
}
