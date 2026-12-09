import { useCallback, useEffect, useRef, useState } from 'react';
import { db, type Encounter } from './db';

export type Seed = Pick<Encounter, 'game' | 'activity' | 'title' | 'data'>;
export type Patch = Partial<Pick<Encounter, 'title' | 'reflection' | 'tags' | 'kept'>> & { data?: Record<string, any> };

/** Loads an encounter, or prepares a new one that is written only once the user changes something. */
export function useEncounter(id: string, seed: () => Seed | null) {
  const [enc, setEnc] = useState<Encounter | null | undefined>(undefined);
  const [status, setStatus] = useState<'' | 'saving' | 'saved' | 'error'>('');
  const ref = useRef<Encounter | null>(null);
  const dirty = useRef(false);
  const timer = useRef<number>(0);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!dirty.current || !ref.current) return;
    dirty.current = false;
    try { await db.encounters.put(ref.current); setStatus('saved'); }
    catch { dirty.current = true; setStatus('error'); }
  }, []);

  useEffect(() => {
    let live = true;
    db.encounters.get(id).then(found => {
      if (!live) return;
      const s = found ? null : seed();
      const now = Date.now();
      ref.current = found ?? (s ? { ...s, id, reflection: '', tags: [], kept: false, createdAt: now, updatedAt: now } : null);
      setEnc(ref.current);
    }).catch(() => { if (live) { setStatus('error'); setEnc(null); } });
    const hide = () => { void flush(); };
    addEventListener('pagehide', hide); document.addEventListener('visibilitychange', hide);
    return () => { live = false; removeEventListener('pagehide', hide); document.removeEventListener('visibilitychange', hide); void flush(); };
  }, [id]);

  const update = useCallback((p: Patch) => {
    const cur = ref.current; if (!cur) return;
    ref.current = { ...cur, ...p, data: { ...cur.data, ...p.data }, updatedAt: Date.now() };
    dirty.current = true; setEnc(ref.current); setStatus('saving');
    clearTimeout(timer.current); timer.current = window.setTimeout(() => void flush(), 400);
    if (p.kept !== undefined) void flush();
  }, [flush]);

  return { enc, update, status };
}
