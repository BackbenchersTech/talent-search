'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

const SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type Turnstile = {
  render: (
    container: HTMLElement,
    options: {
      'sitekey': string;
      'theme': 'light';
      'size': 'flexible' | 'compact';
      'callback': (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
    },
  ) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

interface TurnstileWidgetProps {
  // gets an empty string when the token can no longer be used
  onToken: (token: string) => void;
}

export const TurnstileWidget = ({ onToken }: TurnstileWidgetProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [turnstile, setTurnstile] = useState<Turnstile>();
  const markLoaded = () => setTurnstile(window.turnstile);

  useEffect(() => {
    const container = containerRef.current;
    if (!SITE_KEY || !turnstile || !container) return;

    const widgetId = turnstile.render(container, {
      'sitekey': SITE_KEY,
      'theme': 'light',
      // flexible is at least 300px wide, more than the dialog has on a 360px phone
      'size': container.clientWidth < 300 ? 'compact' : 'flexible',
      'callback': onToken,
      'expired-callback': () => onToken(''),
      'error-callback': () => onToken(''),
    });

    return () => turnstile.remove(widgetId);
  }, [turnstile, onToken]);

  if (!SITE_KEY) return null;

  return (
    <>
      {/* onLoad too: reopening the dialog while the script still loads only fires that */}
      <Script src={SCRIPT_URL} onReady={markLoaded} onLoad={markLoaded} />
      <div ref={containerRef} className='min-h-[65px]' />
    </>
  );
};
