import { useState } from 'react';
import { ordersFor } from '../core/weekly-orders';
import { sealText } from '../core/weekly-share';

/** Shares a finished week, and says what became of it. */
export function ShareSeal({ week, className }: { week: number; className: string }) {
  const [news, setNews] = useState('');
  const share = async () => {
    const text = sealText(week, ordersFor(week), window.location.origin);
    if (window.matchMedia('(pointer: coarse)').matches && navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setNews('Copied. Paste it anywhere.');
    } catch {
      setNews(text);
    }
  };
  return (
    <span className={className}>
      <button type="button" onClick={() => void share()}>
        Share your seal
      </button>
      <span role="status">{news}</span>
    </span>
  );
}
