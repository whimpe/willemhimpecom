import { useEffect } from 'react';

export const VisitBeacon = () => {
  useEffect(() => {
    const key = 'visit-recorded';
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');

    const payload = JSON.stringify({
      referrer: document.referrer,
      page: window.location.pathname,
    });

    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/visit', new Blob([payload], { type: 'application/json' }));
      return;
    }

    fetch('/api/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }, []);

  return null;
};
