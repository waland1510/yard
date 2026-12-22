import { useEffect, useState } from 'react';
import { daysLeft, weekOn } from '../core/weekly-calendar';

const CHECK_MS = 30_000;

/** The week number and the days it has left, kept right on a page left open over midnight. */
export function useThisWeek(): { week: number; days: number } {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const check = () => setNow(new Date());
    const timer = window.setInterval(check, CHECK_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return { week: weekOn(now), days: daysLeft(now) };
}
