import { useEffect, useState } from 'react';

// Router mínimo por hash: funciona en GitHub Pages y en la PWA sin configurar el servidor.
const read = () => {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [p, q = ''] = raw.split('?');
  return { path: p.split('/').filter(Boolean), query: new URLSearchParams(q) };
};

export function useRoute() {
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

export const go = (to: string) => {
  location.hash = to;
};

export const back = (fallback: string) => {
  if (history.length > 1) history.back();
  else go(fallback);
};
