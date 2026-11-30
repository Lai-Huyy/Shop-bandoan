'use client';

import Script from 'next/script';
import { useEffect } from 'react';

declare global {
  interface Window {
    SakugaFX?: {
      readonly calm: boolean;
      ticks(x: number, y: number, options: {
        dir: number; n: number; r: number; len: number; fan: number; life: number;
      }): void;
    };
  }
}

// Native click covers pointer and keyboard activation without delaying the action.
export function ButtonEffects() {
  useEffect(() => {
    function showImpact(event: MouseEvent) {
      const fx = window.SakugaFX;
      if (!fx || fx.calm || !(event.target instanceof Element)) return;
      const button = event.target.closest('button, .shop-button');
      if (!button || button.closest(':disabled, [aria-disabled="true"], [inert]')) return;
      const rect = button.getBoundingClientRect();
      fx.ticks(rect.right + window.scrollX - 6, rect.top + window.scrollY + 2, {
        dir: -1.05, n: 3, r: 4, len: 12, fan: 0.36, life: 0.28,
      });
    }
    document.addEventListener('click', showImpact, true);
    return () => document.removeEventListener('click', showImpact, true);
  }, []);

  return <Script src="/sakuga/core.js" strategy="afterInteractive" />;
}
