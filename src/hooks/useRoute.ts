import { useEffect, useState } from 'react';

export const ROUTES = ['oggi', 'calendario', 'promemoria', 'metodo', 'altro', 'dati', 'info'] as const;
export type Route = (typeof ROUTES)[number];

const read = (): Route => {
  const hash = location.hash.replace('#/', '');
  return ROUTES.find((r) => r === hash) ?? 'oggi';
};

/** Navigazione con hash: funziona offline, con il tasto indietro e in Capacitor. */
export function useRoute(): Route {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
