'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

const SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type Turnstile = {
  render: (
    container: HTMLElement,
    options: { sitekey: string; theme: 'light'; size: 'flexible' | 'compact' },
  ) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

export const TurnstileWidget = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [turnstile, setTurnstile] = useState<Turnstile>();
  const markLoaded = () => setTurnstile(window.turnstile);

  useEffect(() => {
    const container = containerRef.current;
    if (!SITE_KEY || !turnstile || !container) return;

    const widgetId = turnstile.render(container, {
      sitekey: SITE_KEY,
      theme: 'light',
      // flexible is at least 300px wide, more than the dialog has on a 360px phone
      size: container.clientWidth < 300 ? 'compact' : 'flexible',
    });

    return () => turnstile.remove(widgetId);
  }, [turnstile]);

  if (!SITE_KEY) return null;

  return (
    <>
      {/* onLoad too: reopening the dialog while the script still loads only fires that */}
      <Script src={SCRIPT_URL} onReady={markLoaded} onLoad={markLoaded} />
      <div ref={containerRef} className='min-h-[65px]' />
    </>
  );
};
