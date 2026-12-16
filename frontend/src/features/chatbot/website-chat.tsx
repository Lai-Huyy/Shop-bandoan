'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';

const storefrontOrigin = 'https://nicegashop.up.railway.app';

export function WebsiteChat() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(window.location.origin === storefrontOrigin);
  }, []);

  if (!enabled) return null;

  return (
    <Script
      src="https://doiquanai.vn/doiquanai-widget.js"
      data-website-account-id="4dad8d16-9d90-430b-83f8-56851b60a784"
      strategy="afterInteractive"
    />
  );
}
