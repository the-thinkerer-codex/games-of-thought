import type { Out } from './sims';
declare const __PYODIDE_VERSION__: string;
export const TIMEOUT_MS = 20000;
/** Turns the dict a learner's simulate() returns into a chart, or explains what is wrong with it. */
export function toOut(r: unknown): { out?: Out; error?: string } {
  if (r == null) return {};
  const o = r as Record<string, any>;
  if (typeof o !== 'object' || !Array.isArray(o.x) || typeof o.series !== 'object' || !o.series) return { error: 'simulate() should return {"x": [...], "series": {"name": [...]}, "xlabel": "...", "ylabel": "..."}.' };
  const xs: number[] = o.x.map(Number); const names = Object.keys(o.series);
  if (!xs.length || xs.some(v => !Number.isFinite(v))) return { error: '"x" must be a non-empty list of finite numbers.' };
  if (!names.length) return { error: '"series" needs at least one named list of numbers.' };
  for (const n of names) { const v = o.series[n]; if (!Array.isArray(v) || v.length !== xs.length) return { error: `Series “${n}” must be a list with the same length as x (${xs.length}).` }; }
  if (xs.length > 5000) return { error: 'Please return at most 5000 points.' };
  return { out: { x: String(o.xlabel ?? 'x'), y: String(o.ylabel ?? 'value'), readout: [], series: names.slice(0, 3).map(n => ({ name: n, xs, ys: (o.series[n] as unknown[]).map(Number) })) } };
}
export interface RunHandle { stop(): void; done: Promise<{ text: string; out?: Out; error?: string; stopped?: boolean }> }
export function run(code: string, onStatus: (s: string) => void, onOut: (s: string) => void): RunHandle {
  const base = new URL(`./pyodide-v${__PYODIDE_VERSION__}/`, document.baseURI).href;
  const w = new Worker(new URL('./pyworker.ts', import.meta.url), { type: 'module' });
  let text = '', fin: (v: Awaited<RunHandle['done']>) => void = () => {}, over = false;
  const done = new Promise<Awaited<RunHandle['done']>>(r => { fin = r; });
  const end = (v: Omit<Awaited<RunHandle['done']>, 'text'>) => { if (over) return; over = true; clearTimeout(t); w.terminate(); fin({ text, ...v }); };
  const arm = (ms: number, msg: string) => { clearTimeout(t); t = setTimeout(() => end({ error: msg, stopped: true }), ms); };
  let t: ReturnType<typeof setTimeout> = setTimeout(() => {}, 0);
  arm(120000, 'Python took too long to load. Check your connection and try again.');
  w.onmessage = ev => {
    const m = ev.data;
    if (m.type === 'status') { onStatus(m.text); if (m.text === 'Running…') arm(TIMEOUT_MS, `Stopped after ${TIMEOUT_MS / 1000} seconds. Is there a loop that never ends?`); }
    else if (m.type === 'out') { text += m.text + '\n'; onOut(text); }
    else if (m.type === 'done') end(toOut(m.result));
    else if (m.type === 'error') end({ error: m.text });
  };
  w.onerror = e => end({ error: 'The Python worker failed to start: ' + (e.message || 'unknown error') });
  w.postMessage({ code, base });
  return { stop: () => end({ error: 'Stopped.', stopped: true }), done };
}
