import { useEffect, useState } from 'react';
export interface Route { game: string; id: string; q: URLSearchParams }
const parse = (): Route => {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const [game = '', id = ''] = path.split('/');
  return { game, id, q: new URLSearchParams(query) };
};
export function useRoute() {
  const [r, set] = useState(parse);
  useEffect(() => {
    const on = () => { set(parse()); window.scrollTo(0, 0); };
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on);
  }, []);
  return r;
}
export const go = (to: string) => { location.hash = to; };
