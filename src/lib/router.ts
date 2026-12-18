import { useEffect, useState } from 'react';

/** Einfaches Routing über den #-Teil der Adresse (funktioniert auf GitHub Pages ohne Server). */
export function useRoute(): string[] {
  const parse = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || '').split('/').filter(Boolean);
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function go(path: string) {
  location.hash = '#/' + path.replace(/^\//, '');
}

/** Übergabe von Daten an die nächste Seite (z. B. Stellung fürs Analysebrett) */
export const handoff = {
  set(key: string, v: unknown) {
    sessionStorage.setItem('handoff.' + key, JSON.stringify(v));
  },
  take<T>(key: string): T | null {
    const v = sessionStorage.getItem('handoff.' + key);
    sessionStorage.removeItem('handoff.' + key);
    return v ? (JSON.parse(v) as T) : null;
  },
};
