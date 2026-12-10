/// <reference lib="webworker" />
// Runs the learner's Python in a separate thread, so a runaway loop can be stopped by ending this worker.
interface PyodideLike { runPythonAsync(code: string, o?: { globals: unknown }): Promise<any>; globals: { get(k: string): any }; setStdout(o: { batched: (s: string) => void }): void; setStderr(o: { batched: (s: string) => void }): void }
let py: PyodideLike | null = null;
const say = (m: unknown) => (self as unknown as Worker).postMessage(m);
self.onmessage = async (ev: MessageEvent<{ code: string; base: string }>) => {
  const { code, base } = ev.data;
  try {
    if (!py) {
      say({ type: 'status', text: 'Loading Python (the first time downloads about 12 MB, then it is kept for offline use)…' });
      const mod = await import(/* @vite-ignore */ base + 'pyodide.mjs');
      py = await mod.loadPyodide({ indexURL: base }) as PyodideLike;
    }
    say({ type: 'status', text: 'Running…' });
    py.setStdout({ batched: s => say({ type: 'out', text: s }) });
    py.setStderr({ batched: s => say({ type: 'out', text: s }) });
    const g = py.globals.get('dict')();
    await py.runPythonAsync(code, { globals: g });
    let result: unknown = null;
    const f = g.get('simulate');
    if (f) { const r = f(); result = r?.toJs ? r.toJs({ dict_converter: Object.fromEntries }) : r; r?.destroy?.(); f.destroy?.(); }
    g.destroy?.();
    say({ type: 'done', result });
  } catch (e) { say({ type: 'error', text: String((e as Error).message ?? e) }); }
};
