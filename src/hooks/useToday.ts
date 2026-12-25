import { useEffect, useState } from 'react';
import { toISO } from '../utils/dates';

/** Data odierna, aggiornata anche se l'app resta aperta oltre mezzanotte. */
export function useToday() {
  const [today, setToday] = useState(() => toISO(new Date()));
  useEffect(() => {
    const update = () => setToday(toISO(new Date()));
    const timer = setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return today;
}
