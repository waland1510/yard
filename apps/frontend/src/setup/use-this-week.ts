import { useEffect, useState } from 'react';
import { daysLeft, weekOn } from '../core/weekly-calendar';

const CHECK_MS = 30_000;

/** Kept right on a page left open over midnight. */
export function useToday(): Date {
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
  return now;
}

/** The week number and the days it has left. */
export function useThisWeek(): { week: number; days: number } {
  const now = useToday();
  return { week: weekOn(now), days: daysLeft(now) };
}
