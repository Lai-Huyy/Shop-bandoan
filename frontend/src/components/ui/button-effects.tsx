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
      shards(x: number, y: number, options: {
        n: number; speed: number; size: number; life: number;
      }): void;
      ring(x: number, y: number, options: {
        rx: number; ry: number; life: number; w: number;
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
      if (event.target.closest('[role="checkbox"], [role="radio"], input[type="checkbox"], input[type="radio"]')) return;
      const button = event.target.closest('button, .shop-button');
      if (!button || button.closest(':disabled, [aria-disabled="true"], [inert]')) return;
      const rect = button.getBoundingClientRect();
      fx.ticks(rect.right + window.scrollX - 6, rect.top + window.scrollY + 2, {
        dir: -1.05, n: 3, r: 4, len: 12, fan: 0.36, life: 0.28,
      });
    }
    function showSelection(event: Event) {
      const fx = window.SakugaFX;
      const target = event.target;
      if (!fx || fx.calm || !(target instanceof HTMLElement)) return;
      if (!(target instanceof HTMLInputElement) || !['checkbox', 'radio'].includes(target.type) || !target.checked || target.disabled) return;
      // Radix renders a hidden input adjacent to its visible control.
      const visible = target.parentElement?.querySelector<HTMLElement>(
        '[role="checkbox"], [role="radio"]',
      ) ?? target;
      const rect = visible.getBoundingClientRect();
      const x = rect.left + rect.width / 2 + window.scrollX;
      const y = rect.top + rect.height / 2 + window.scrollY;
      if (target.type === 'checkbox') {
        fx.shards(x, y, { n: 4, speed: 70, size: 3, life: 0.3 });
      } else {
        fx.ring(x, y, { rx: 13, ry: 13, life: 0.25, w: 2 });
      }
    }
    document.addEventListener('click', showImpact, true);
    document.addEventListener('change', showSelection);
    return () => {
      document.removeEventListener('click', showImpact, true);
      document.removeEventListener('change', showSelection);
    };
  }, []);

  return <Script src="/sakuga/core.js" strategy="afterInteractive" />;
}
