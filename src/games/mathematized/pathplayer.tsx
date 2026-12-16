import { useEffect, useRef, useState, type ComponentType } from 'react';
import { simById, defaults, type Out, type P } from './sims';
import { compareGuess, gradeNumber, checkProgram, parseChecks, hasBlanks, type Path, type Screen } from './paths';
import { run } from './pyclient';
import { open } from '../../ui/kit';

type A = Record<string, any>;
interface Props { path: Path; data: A; update: (p: any) => void; Chart: ComponentType<{ o: Out }>; Grid: ComponentType<{ g: NonNullable<Out['grid']> }> }

function SimView({ id, params, Chart, Grid }: { id: string; params: P; Chart: Props['Chart']; Grid: Props['Grid'] }) {
  const o = simById(id)!.run(params);
  return <>{o.grid && <Grid g={o.grid} />}<Chart o={o} /></>;
}

export function PathPlayer({ path, data, update, Chart, Grid }: Props) {
  const step: number = Math.min(data.step ?? 0, path.screens.length), answers: A = data.answers ?? {}, hints: A = data.hints ?? {};
  const s: Screen | undefined = path.screens[step], head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus(); }, [step]);
  const setA = (id: string, v: A) => update({ data: { answers: { ...answers, [id]: { ...answers[id], ...v } } } });
  const go = (n: number) => update({ data: { step: Math.max(0, Math.min(path.screens.length, n)) } });
  const a: A = s ? answers[s.id] ?? {} : {};
  const done = s ? canNext(s, a) : true;
  return <section aria-label={path.title}>
    <p className="muted" role="status">{s ? `Step ${step + 1} of ${path.screens.length}` : 'Finished'}<progress style={{ marginLeft: '.6rem', verticalAlign: 'middle' }} max={path.screens.length} value={step} aria-label="Progress" /></p>
    {s ? <article className="wonder"><Body s={s} a={a} setA={v => setA(s.id, v)} answers={answers} path={path} hintsUsed={hints[s.id] ?? 0} useHint={() => update({ data: { hints: { ...hints, [s.id]: (hints[s.id] ?? 0) + 1 } } })} head={head} Chart={Chart} Grid={Grid} /></article> : <Finish path={path} answers={answers} head={head} />}
    <div className="bar"><button disabled={step === 0} onClick={() => go(step - 1)}>← Back</button>{s && <button className="primary" disabled={!done} onClick={() => go(step + 1)}>{step === path.screens.length - 1 ? 'Finish' : 'Next →'}</button>}</div>
    {s && !done && <p className="muted"><small>Answer to continue. Stuck? Use a hint, or reveal the answer after a try.</small></p>}
  </section>;
}

function canNext(s: Screen, a: A): boolean {
  switch (s.t) { case 'hook': return true; case 'choice': return s.predict ? a.picked != null : !!(a.correct || a.revealed); case 'guess': return !!a.locked; case 'explore': return !s.goal || !!(a.done || a.revealed); case 'number': return !!(a.ok || a.revealed); case 'code': return !!(a.ok || a.revealed); }
}

function Hints({ s, n, use }: { s: { hints: string[] }; n: number; use: () => void }) {
  if (!s.hints.length) return null;
  return <div>{s.hints.slice(0, n).map((h, i) => <p key={i} className="muted"><b>Hint {i + 1}:</b> {h}</p>)}
    {n < s.hints.length && <button onClick={use}>Hint ({n}/{s.hints.length} used)</button>}</div>;
}

function Body({ s, a, setA, answers, path, hintsUsed, useHint, head, Chart, Grid }: { s: Screen; a: A; setA: (v: A) => void; answers: A; path: Path; hintsUsed: number; useHint: () => void; head: React.RefObject<HTMLHeadingElement | null>; Chart: Props['Chart']; Grid: Props['Grid'] }) {
  const title = s.t === 'hook' ? s.title : ({ choice: 'A question', guess: 'Make a guess', explore: 'Explore', number: 'Work it out', code: 'Write it in Python' } as const)[s.t];
  const reveal = (v: A = {}) => <button onClick={() => setA({ revealed: true, ...v })}>Show me the answer</button>;
  const h = <h2 ref={head} tabIndex={-1}>{title}</h2>;
  if (s.t === 'hook') return <>{h}{s.body.map((t, i) => <p key={i} className={i === 0 ? 'hook' : ''}>{t}</p>)}{s.sim && <SimView id={s.sim.id} params={s.sim.params} Chart={Chart} Grid={Grid} />}</>;
  if (s.t === 'choice') {
    const picked: number | undefined = a.picked, ok = picked === s.correct, prior = s.recall ? path.screens.find(x => x.id === s.recall) : undefined, pa = s.recall ? answers[s.recall] : undefined;
    return <>{h}<p><b>{s.q}</b></p>
      <div role="radiogroup" aria-label={s.q}>{s.options.map((o, i) => <button key={i} role="radio" aria-checked={picked === i} className={picked === i ? 'primary' : ''} style={{ display: 'block', width: '100%', textAlign: 'left', margin: '.3rem 0' }}
        onClick={() => setA(s.predict ? { picked: i } : { picked: i, tries: (a.tries ?? 0) + 1, correct: i === s.correct || a.correct })}>{o.text}</button>)}</div>
      {!s.predict && picked != null && <p role="status"><b>{ok ? 'Right. ' : 'Not quite. '}</b>{s.options[picked].feedback}</p>}
      {s.predict && picked != null && <p role="status" className="muted">Locked in. You will see what the model says soon.</p>}
      {!s.predict && (a.correct || a.revealed) && <><p>{s.why}</p>{prior && pa?.picked != null && prior.t === 'choice' && <p><b>Your earlier prediction:</b> “{prior.options[pa.picked].text}”. The model says: “{prior.options[prior.correct].text}”. {pa.picked === prior.correct ? 'You were right.' : 'That is the surprise, and it is worth noticing.'}</p>}</>}
      {!s.predict && !a.correct && !a.revealed && <><Hints s={s} n={hintsUsed} use={useHint} />{(a.tries ?? 0) >= 2 && reveal({ picked: s.correct })}</>}</>;
  }
  if (s.t === 'guess') {
    const val: number = a.value ?? s.start; const truth = a.locked ? s.truth() : 0, cmp = a.locked ? compareGuess(val, truth) : null;
    const span = s.max - s.min, X = (v: number) => 20 + (v - s.min) / span * 560;
    return <>{h}<p><b>{s.q}</b></p>
      <label className="field"><span>Your guess: {val.toFixed(1)} {s.unit}</span><input type="range" min={s.min} max={s.max} step={s.step} value={val} disabled={!!a.locked} onChange={e => setA({ value: +e.target.value })} /></label>
      {!a.locked ? <><button className="primary" onClick={() => setA({ value: val, locked: true })}>Lock in my guess</button><Hints s={s} n={hintsUsed} use={useHint} /></> : <>
        <svg viewBox="0 0 600 70" className="plot" role="img" aria-label={`Number line from ${s.min} to ${s.max}. Your guess ${val.toFixed(1)}, the model ${truth.toFixed(1)}.`}><line x1="20" y1="40" x2="580" y2="40" stroke="var(--muted)" />
          <circle cx={X(val)} cy="40" r="7" fill="var(--ink)" /><text x={X(val)} y="22" textAnchor="middle" fontSize="12" fill="var(--ink)">you</text>
          <circle cx={X(truth)} cy="40" r="7" fill="var(--accent)" /><text x={X(truth)} y="62" textAnchor="middle" fontSize="12" fill="var(--accent)">model</text></svg>
        <p role="status"><b>{cmp!.close ? 'Close. ' : 'Not close. '}</b>{cmp!.text}</p><p>{s.why}</p></>}</>;
  }
  if (s.t === 'explore') {
    const sim = simById(s.sim)!, params: P = { ...defaults(sim), ...s.params, ...(a.params ?? {}) }, hit = !!s.goal?.test(params);
    return <>{h}<p><b>{s.task}</b></p>
      {sim.params.filter(q => s.controls.includes(q.k)).map(q => <label className="field" key={q.k}><span>{q.label}: {params[q.k]}</span><input type="range" min={q.min} max={q.max} step={q.step} value={params[q.k]} onChange={e => { const np = { ...params, [q.k]: +e.target.value }; setA({ params: np, ...(s.goal?.test(np) ? { done: true } : {}) }); }} /></label>)}
      <SimView id={s.sim} params={params} Chart={Chart} Grid={Grid} />
      {s.goal && <p role="status"><b>{hit || a.done ? '✓ ' + s.goal.text : 'Not yet.'}</b></p>}
      {(a.done || a.revealed || !s.goal) && <p>{s.why}</p>}
      {s.goal && !a.done && !a.revealed && <><Hints s={s} n={hintsUsed} use={useHint} />{hintsUsed >= s.hints.length && reveal()}</>}</>;
  }
  if (s.t === 'number') return <NumberScreen s={s} a={a} setA={setA} h={h} hintsUsed={hintsUsed} useHint={useHint} reveal={reveal} />;
  return <CodeScreen s={s} a={a} setA={setA} h={h} hintsUsed={hintsUsed} useHint={useHint} reveal={reveal} />;
}

function NumberScreen({ s, a, setA, h, hintsUsed, useHint, reveal }: { s: Extract<Screen, { t: 'number' }>; a: A; setA: (v: A) => void; h: React.ReactNode; hintsUsed: number; useHint: () => void; reveal: () => React.ReactNode }) {
  const [txt, setTxt] = useState<string>(a.text ?? ''); const r = a.last != null ? gradeNumber(s, a.last) : null;
  const submit = () => { const v = Number(txt); const g = gradeNumber(s, v); setA({ text: txt, last: Number.isFinite(v) ? v : null, ok: g.ok || a.ok, tries: (a.tries ?? 0) + 1 }); };
  return <>{h}<p><b>{s.q}</b></p>
    <div className="bar"><label className="field"><span>Your answer{s.unit ? ` (${s.unit})` : ''}</span><input inputMode="decimal" value={txt} onChange={e => setTxt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') submit(); }} /></label><button className="primary" disabled={!txt.trim()} onClick={submit}>Check</button></div>
    {r && <p role="status"><b>{r.ok ? 'Yes. ' : 'Not yet. '}</b>{r.ok ? '' : r.text}</p>}
    {(a.ok || a.revealed) ? <p>{s.why}</p> : <><Hints s={s} n={hintsUsed} use={useHint} />{(a.tries ?? 0) >= 2 && reveal()}</>}</>;
}

function CodeScreen({ s, a, setA, h, hintsUsed, useHint, reveal }: { s: Extract<Screen, { t: 'code' }>; a: A; setA: (v: A) => void; h: React.ReactNode; hintsUsed: number; useHint: () => void; reveal: () => React.ReactNode }) {
  const code: string = a.code ?? s.template; const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const check = async () => {
    if (hasBlanks(code)) { setMsg('There are still blanks (___). Fill every one first.'); return; }
    setBusy(true); setMsg('Loading Python (first time about 12 MB)…');
    const r = await run(code + checkProgram(s.checks), t => setMsg(t), () => {}).done; setBusy(false);
    const res = parseChecks(r.text, s.checks.length);
    if (r.error || !res) { setMsg(''); setA({ error: r.error ?? 'The checks did not run. Check that both functions are defined.', results: null }); return; }
    setMsg(''); setA({ results: res, error: '', ok: res.every(Boolean) || a.ok, tries: (a.tries ?? 0) + 1 });
  };
  return <>{h}<p><b>{s.intro}</b></p>
    <label className="field"><span>Your code</span><textarea rows={10} value={code} spellCheck={false} onChange={e => setA({ code: e.target.value })} style={{ fontFamily: 'ui-monospace, Menlo, Consolas, monospace', whiteSpace: 'pre', overflowX: 'auto' }} /></label>
    <div className="bar"><button className="primary" disabled={busy} onClick={check}>Check my code</button><button disabled={busy} onClick={() => setA({ code: s.template })}>Restore blanks</button><small role="status">{msg}</small></div>
    <p className="muted"><small>Runs on this device, stops after 20 seconds. Only run code you understand.</small></p>
    {a.error && <p role="alert"><b>Problem:</b> <code style={{ whiteSpace: 'pre-wrap' }}>{a.error}</code></p>}
    {a.results && <ul aria-label="Checks">{s.checks.map((c, i) => <li key={c.label}>{a.results[i] ? '✓' : '✗'} {c.label}</li>)}</ul>}
    {a.ok ? <p><b>All checks pass.</b> {s.why}</p> : a.revealed ? <><p><b>One answer:</b></p><pre>{s.solution}</pre><p>{s.why}</p></> : <><Hints s={s} n={hintsUsed} use={useHint} />{(a.tries ?? 0) >= 2 && reveal()}</>}</>;
}

function Finish({ path, answers, head }: { path: Path; answers: A; head: React.RefObject<HTMLHeadingElement | null> }) {
  const guesses = path.screens.filter((x): x is Extract<Screen, { t: 'guess' }> => x.t === 'guess' && answers[x.id]?.locked);
  return <article className="wonder"><h2 ref={head} tabIndex={-1}>You have modelled it</h2>
    <p>You predicted, tested, explained and wrote the rule yourself.</p>
    {guesses.length > 0 && <><h3>Your guesses against the model</h3><ul>{guesses.map(g => <li key={g.id}>{compareGuess(answers[g.id].value, g.truth()).text}</li>)}</ul></>}
    <p className="muted">The model is a toy. Real traffic has lanes, overtaking and drivers who anticipate. Which of those would you add first?</p>
    <div className="bar"><button className="primary" onClick={() => open('mathematized', { e: 'traffic' })}>Open this as a notebook</button><a href="#/mathematized">Back to Life Mathematized</a></div></article>;
}
