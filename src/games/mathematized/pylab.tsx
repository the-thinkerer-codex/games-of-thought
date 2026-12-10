import { useEffect, useRef, useState, type ComponentType } from 'react';
import { run, type RunHandle } from './pyclient';
import { lessons } from './lessons';
import type { Out } from './sims';
import { Head } from '../../ui/kit';

type ChartC = ComponentType<{ o: Out }>;

/** A code box with Run and Stop. The code runs in a separate thread on this device; nothing is sent anywhere. */
export function PyEditor({ code, onChange, Chart, label = 'Python code' }: { code: string; onChange: (v: string) => void; Chart: ChartC; label?: string }) {
  const [busy, setBusy] = useState(false), [status, setStatus] = useState(''), [text, setText] = useState(''), [err, setErr] = useState(''), [out, setOut] = useState<Out | null>(null);
  const h = useRef<RunHandle | null>(null);
  useEffect(() => () => h.current?.stop(), []);
  const go = async () => {
    setBusy(true); setErr(''); setText(''); setOut(null); setStatus('Starting…');
    h.current = run(code, setStatus, setText);
    const r = await h.current.done;
    setBusy(false); setStatus(''); setText(r.text); setErr(r.error ?? ''); setOut(r.out ?? null);
  };
  return <section aria-label="Python workshop">
    <label className="field"><span>{label}</span>
      <textarea value={code} onChange={e => onChange(e.target.value)} rows={14} spellCheck={false} autoCapitalize="off" autoCorrect="off" style={{ fontFamily: 'ui-monospace, Menlo, Consolas, monospace', fontSize: '.9rem', tabSize: 4, whiteSpace: 'pre', overflowX: 'auto' }}
        onKeyDown={e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const t = e.currentTarget, s = t.selectionStart; onChange(code.slice(0, s) + '    ' + code.slice(t.selectionEnd)); requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4; }); } }} /></label>
    <div className="bar"><button className="primary" disabled={busy || !code.trim()} onClick={go}>Run</button><button disabled={!busy} onClick={() => h.current?.stop()}>Stop</button>
      <small role="status">{status}</small></div>
    <p className="muted"><small>Python runs on this device, in the browser. The first run downloads about 12 MB, then it works offline. Only run code you understand; code pasted from elsewhere can do anything Python can. A run is stopped after 20 seconds.</small></p>
    {err && <p role="alert"><b>Problem:</b> <code style={{ whiteSpace: 'pre-wrap' }}>{err}</code></p>}
    {text && <pre aria-label="Console output" style={{ whiteSpace: 'pre-wrap', overflowX: 'auto' }}>{text}</pre>}
    {out && <Chart o={out} />}
  </section>;
}

const key = (id: string) => 'got-py-' + id;
const read = (id: string, d: string) => { try { return localStorage.getItem(key(id)) ?? d; } catch { return d; } };

/** Lessons page: scratch space for learning. Work you want to keep goes in a notebook, which is saved and backed up. */
export function PyLessons({ lesson, Chart, seeded }: { lesson: string | null; Chart: ChartC; seeded?: string | null }) {
  const cur = lessons.find(l => l.id === lesson) ?? lessons[0];
  const [code, setCode] = useState(() => seeded ?? read(cur.id, cur.code));
  useEffect(() => { setCode(seeded ?? read(cur.id, cur.code)); }, [cur.id, seeded]);
  const change = (v: string) => { setCode(v); try { localStorage.setItem(key(cur.id), v); } catch { /* storage may be unavailable */ } };
  return <><Head title="Python workshop" line="Turn a model into a simulation you wrote yourself." /><a className="back" href="#/mathematized">← Back</a>
    <nav aria-label="Lessons" className="bar">{lessons.map(l => <a key={l.id} className={'chip' + (l.id === cur.id ? ' on' : '')} aria-current={l.id === cur.id ? 'page' : undefined} href={`#/mathematized/pylab?l=${l.id}`}>{l.title}</a>)}</nav>
    <h2>{cur.title}</h2><p>{cur.idea}</p>
    <PyEditor code={code} onChange={change} Chart={Chart} />
    <h3>Try this</h3><ol>{cur.tasks.map(t => <li key={t}>{t}</li>)}</ol>
    <div className="bar"><button onClick={() => { if (confirm('Replace your code with the lesson’s starting code?')) change(cur.code); }}>Restore starting code</button></div>
    <p className="muted"><small>These lessons are scratch space kept in this browser only and not in backups. To keep a simulation, write it in a notebook (Mathematise stage), which is saved and backed up.</small></p></>;
}
