'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { useEffect, useState } from 'react';

const StoreChat = dynamic(() => import('./store-chat').then((mod) => mod.StoreChat));
const storefrontOrigin = 'https://nicegashop.up.railway.app';

export function WebsiteChat() {
  const pathname = usePathname();
  const [provider, setProvider] = useState<'nicer' | 'local'>();

  useEffect(() => {
    setProvider(window.location.origin === storefrontOrigin ? 'nicer' : 'local');
  }, []);

  if (provider === 'local') return pathname === '/' ? <StoreChat /> : null;
  if (!provider) return null;

  return (
    <Script
      src="https://doiquanai.vn/doiquanai-widget.js"
      data-website-account-id="4dad8d16-9d90-430b-83f8-56851b60a784"
      strategy="afterInteractive"
      onError={() => setProvider('local')}
    />
  );
}
