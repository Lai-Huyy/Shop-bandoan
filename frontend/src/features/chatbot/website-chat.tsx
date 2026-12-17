'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { getNicerAccountId, storefrontOrigin } from './nicer-config';

export function WebsiteChat() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(window.location.origin === storefrontOrigin);
  }, []);

  const nicerAccountId = getNicerAccountId();
  if (!enabled || !nicerAccountId) return null;

  return (
    <Script
      src="https://doiquanai.vn/doiquanai-widget.js"
      data-website-account-id={nicerAccountId}
      data-api-base-url="/nicer"
      strategy="afterInteractive"
    />
  );
}
