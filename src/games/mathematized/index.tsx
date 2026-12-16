import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import type { Route } from '../../core/router';
import { db, uid, type Doc } from '../../core/db';
import { Area, Head, Past, Session, open } from '../../ui/kit';
import { Assist, useAsk } from '../../ui/assist';
import { ask, getKey } from '../../core/ai';
import { PyEditor, PyLessons } from './pylab';
import { PathPlayer } from './pathplayer';
import { paths, pathById } from './paths';
import { cardFields, emptyCard, pythonSkeleton } from './modelcard';
import { lessons } from './lessons';
import { SYSTEM_PROMPT, buildPrompt, parseCandidates, rank, stash, toSeed, type Scored } from './curiosity';
import { birthday, largestComponent, logistic, queue, removalOrder, scaleFree, sir } from './math';
import { defaults, physSims, simById, type Out, type P } from './sims';
import { concepts, conceptById, phenomena, phenomenonById, related, themes, equationSet, hooks, type Phenomenon } from './phenomena';
import { registry, byTier, sectionize, searchDoc, type Source } from './sources';
type LP = Record<string, number>;
const W = 600, H = 260;
const path = (ys: number[], max: number) => ys.map((y, i) => `${i ? 'L' : 'M'}${(i / Math.max(1, ys.length - 1) * (W - 20) + 10).toFixed(1)},${(H - 10 - Math.min(y / max, 1) * (H - 20)).toFixed(1)}`).join('');
function Plot({ series, max, label }: { series: number[][]; max: number; label: string }) {
  const colors = ['var(--accent)', 'var(--ink)', 'var(--muted)'];
  return <svg className="plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>{series.map((s, i) => <path key={i} d={path(s, max)} fill="none" stroke={colors[i]} strokeWidth={i ? 1.3 : 2} />)}</svg>;
}
interface Sim { sliders: [string, string, number, number, number, number][]; render: (p: LP) => ReactElement }
const legacy: Record<string, Sim> = {
  chaos: { sliders: [['r', 'Growth rate r', 2.5, 4, 0.01, 3.7], ['x', 'Initial value x₀', 0.05, 0.95, 0.01, 0.2], ['d', 'Disturbance (millionths)', 0, 1000, 1, 10]], render: p => {
    const a = logistic(p.r, p.x), b = logistic(p.r, p.x + p.d / 1e6); const k = a.findIndex((v, i) => Math.abs(v - b[i]) > 0.1);
    return <><p>xₙ₊₁ = r·xₙ(1 − xₙ)</p><Plot series={[a, b]} max={1} label="Two trajectories of the logistic map" /><p>{k < 0 ? 'The two paths stay within 0.1 of each other for 60 steps.' : `The paths differ by more than 0.1 first at step ${k}.`}</p></>;
  } },
  queue: { sliders: [['l', 'Arrivals per minute λ', 0.1, 1.2, 0.01, 0.8], ['m', 'Services per minute μ', 0.5, 1.5, 0.01, 1], ['s', 'Random seed', 1, 50, 1, 7]], render: p => {
    const q = queue(p.l, p.m, 600, p.s);
    return <><p>Wₙ₊₁ = max(0, Wₙ + Sₙ − Aₙ₊₁) · ρ = λ/μ = {(p.l / p.m).toFixed(2)}</p><Plot series={[q.waits]} max={Math.max(1, ...q.waits)} label="Waiting time of successive customers" />
      <p>Simulated mean wait over 600 arrivals: {q.mean.toFixed(1)} min. Long-run theory: {isFinite(q.theory) ? q.theory.toFixed(1) + ' min' : 'no steady state; the line grows without limit'}. Peak: {Math.max(...q.waits).toFixed(1)} min.</p></>;
  } },
  network: { sliders: [['f', 'Fraction of nodes removed', 0, 0.9, 0.01, 0.1], ['m', 'Links per newcomer', 1, 4, 1, 2], ['s', 'Random seed', 1, 50, 1, 3]], render: p => {
    const g = scaleFree(150, p.m, p.s);
    const curve = (t: boolean) => { const o = removalOrder(g, t, p.s + 1); return Array.from({ length: 31 }, (_, i) => largestComponent(g, new Set(o.slice(0, Math.round(i * 0.03 * 150)))) / 150); };
    const k = Math.round(p.f * 150);
    return <><p>Largest connected group as nodes are removed (0 to 90%). Strong line: random failure. Thin line: hubs attacked first.</p><Plot series={[curve(false), curve(true)]} max={1} label="Network robustness curves" />
      <p>At {Math.round(p.f * 100)}% removed: random leaves {largestComponent(g, new Set(removalOrder(g, false, p.s + 1).slice(0, k)))} of 150 connected together; targeted leaves {largestComponent(g, new Set(removalOrder(g, true, p.s + 1).slice(0, k)))}.</p></>;
  } },
  spread: { sliders: [['b', 'Transmission β', 0.02, 0.8, 0.01, 0.3], ['g', 'Loss of interest γ', 0.02, 0.5, 0.01, 0.1]], render: p => {
    const o = sir(p.b, p.g);
    return <><p>Strong: spreading now. Thin: not yet reached. Faint: moved on. β/γ = {(p.b / p.g).toFixed(2)}</p><Plot series={[o.map(x => x.i), o.map(x => x.s), o.map(x => x.r)]} max={1} label="Spread of an idea over time" />
      <p>Peak share spreading: {(Math.max(...o.map(x => x.i)) * 100).toFixed(1)}%. Ever reached after 120 steps: {((1 - o.at(-1)!.s) * 100).toFixed(1)}%.</p></>;
  } },
  birthday: { sliders: [['n', 'People in the room', 2, 100, 1, 23], ['d', 'Equally likely categories', 50, 1000, 5, 365]], render: p =>
    <><p>P(some match) = 1 − ∏ (1 − k/d), k = 0 … n−1</p><Plot series={[Array.from({ length: 100 }, (_, n) => birthday(n + 1, p.d))]} max={1} label="Probability of a shared category by group size" /><p>With {p.n} people: {(birthday(p.n, p.d) * 100).toFixed(1)}%.</p></> },
};
const GUARD = 'You are a careful physics and mathematics tutor inside a learning app. Never invent laws, constants, data or citations. Do not attribute anything to Jearl Walker or any book unless the user supplied that text. State assumptions and where a model fails. Mark anything you are unsure of. Keep to what was asked.\n\n';
const steps: [string, string][] = [['variables', 'Variables and units'], ['assumptions', 'Assumptions'], ['relations', 'Relationships between variables'], ['model', 'Your mathematical representation'], ['predictions', 'Predictions or solutions'], ['limits', 'Limitations and rival models']];

function Chart({ o }: { o: Out }) {
  const all = o.series.flatMap(s => s.ys).filter(Number.isFinite), xsAll = o.series.flatMap(s => s.xs);
  const y0 = Math.min(...all, 0), y1 = Math.max(...all, 1e-9), x0 = Math.min(...xsAll), x1 = Math.max(...xsAll);
  const X = (x: number) => 50 + (x - x0) / (x1 - x0 || 1) * 530, Y = (y: number) => 230 - (y - y0) / (y1 - y0 || 1) * 210;
  const col = ['var(--accent)', 'var(--ink)', 'var(--muted)'];
  const fmt = (v: number) => Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0) ? v.toExponential(1) : (+v.toPrecision(3)).toString();
  return <figure><svg className="plot" viewBox="0 0 600 270" role="img" aria-label={`${o.y} against ${o.x}: ${o.series.map(s => s.name).join(', ')}`}>
    {o.series.map((s, i) => <path key={s.name} d={s.xs.map((x, j) => `${j ? 'L' : 'M'}${X(x).toFixed(1)},${Y(s.ys[j]).toFixed(1)}`).join('')} fill="none" stroke={col[i % 3]} strokeWidth={i ? 1.4 : 2} strokeDasharray={s.dashed ? '5 4' : undefined} />)}
    <line x1="50" y1="230" x2="580" y2="230" stroke="var(--muted)" /><line x1="50" y1="20" x2="50" y2="230" stroke="var(--muted)" />
    <g fontSize="11" fill="var(--muted)"><text x="50" y="246">{fmt(x0)}</text><text x="580" y="246" textAnchor="end">{fmt(x1)}</text><text x="315" y="262" textAnchor="middle">{o.x}</text>
      <text x="46" y="26" textAnchor="end">{fmt(y1)}</text><text x="46" y="230" textAnchor="end">{fmt(y0)}</text><text x="60" y="14">{o.y}</text></g></svg>
    <figcaption>{o.series.map((s, i) => <span key={s.name} style={{ marginRight: '1rem' }}><span style={{ color: col[i % 3] }}>{s.dashed ? '╌╌' : '━━'}</span> {s.name}</span>)}</figcaption></figure>;
}


function Grid({ g }: { g: NonNullable<Out['grid']> }) {
  return <figure><svg className="plot" viewBox={`0 0 ${g.cols} ${g.rows.length}`} preserveAspectRatio="none" style={{ aspectRatio: `${g.cols} / ${g.rows.length * 1.4}` }} role="img" aria-label="Space–time picture of the road: each dot is a car, bright when stopped, time runs downward">
    {g.rows.flatMap((row, t) => row.map((v, x) => v < 0 ? null : <rect key={`${t}-${x}`} x={x} y={t} width="1" height="1" fill={v === 0 ? 'var(--accent)' : 'var(--ink)'} fillOpacity={v === 0 ? 1 : 0.28} />))}</svg>
    <figcaption>Road position across, time downward. Bright dots are stopped cars.</figcaption></figure>;
}

/** An original simulation panel: parameters, reset, saved configurations and stated idealisations. */
function SimPanel({ id, data, update }: { id: string; data: Record<string, any>; update: (p: any) => void }) {
  const s = simById(id)!; const params: P = { ...defaults(s), ...(data.params ?? {}) }; const saved: { name: string; params: P }[] = data.saved ?? []; const [name, setName] = useState('');
  const o = s.run(params);
  return <section aria-label={`Simulation: ${s.name}`}><h3>Simulation: {s.name}</h3><p><code>{s.equation}</code></p>
    {s.params.map(q => <label className="field" key={q.k}><span>{q.label}: {params[q.k]}{q.unit ? ' ' + q.unit : ''}</span>
      <input type="range" min={q.min} max={q.max} step={q.step} value={params[q.k]} onChange={ev => update({ data: { params: { ...params, [q.k]: +ev.target.value } } })} /></label>)}
    <div className="bar"><button onClick={() => update({ data: { params: defaults(s) } })}>Reset parameters</button>
      <input aria-label="Name for this configuration" placeholder="Name this setting" value={name} onChange={e => setName(e.target.value)} />
      <button disabled={!name.trim()} onClick={() => { update({ data: { saved: [...saved, { name: name.trim(), params }] } }); setName(''); }}>Save configuration</button></div>
    {saved.length > 0 && <ul>{saved.map((c, i) => <li key={i}><b>{c.name}</b> <button onClick={() => update({ data: { params: c.params } })}>Load</button> <button onClick={() => update({ data: { saved: saved.filter((_, j) => j !== i) } })}>Remove</button></li>)}</ul>}
    {o.grid && <Grid g={o.grid} />}<Chart o={o} /><ul>{o.readout.map(r => <li key={r}>{r}</li>)}</ul>
    <details><summary>What this simulation idealises</summary><ul>{s.idealisations.map(x => <li key={x}>{x}</li>)}</ul><p className="muted">A simulation shows what the model says, not what nature does. Check it against an experiment.</p></details></section>;
}
const ctx = (e: { title: string; data: Record<string, any> }, p?: Phenomenon) => [`Phenomenon: ${e.title}`, `Question: ${e.data.question || p?.question || ''}`, p ? `Stated model/assumptions in app: ${p.assumptions.join('; ')}` : '', `My conjecture (${e.data.confidence || 'confidence not stated'}): ${e.data.conjecture ?? ''}`, `What I noticed: ${e.data.investigate ?? ''}`, `My physics: ${e.data.physics ?? ''}`,
  ...steps.map(([k, l]) => `${l}: ${e.data[k] ?? ''}`), `Simulation parameters: ${JSON.stringify(e.data.params ?? {})}`, `Experiment notes: ${e.data.experimentResults ?? ''}`, `Conclusion: ${e.data.conclusion ?? ''}`].filter(Boolean).join('\n');
const actions = (c: string) => ([
  ['Explain the intuition', 'Explain the intuition behind this phenomenon in plain language, without equations first.'],
  ['Explain the physics', 'Explain the physics: which principles apply and why. Name the assumptions.'],
  ['Explain the mathematics', 'Explain the mathematics that represents it, step by step, defining every symbol.'],
  ['Derive the relationship', 'Derive the key relationship from first principles, clearly marking each assumption.'],
  ['Give me one hint', 'Give a single hint, phrased as a question. Do not solve it.'],
  ['Show a worked example', 'Give a short worked numerical example with units, then say what to check.'],
  ['Test my understanding', 'Ask me three questions of increasing difficulty about this, one at a time in a list, without answers.'],
  ['Suggest an experiment', 'Suggest a safe experiment using household items, what to measure, and what result would disprove my conjecture.'],
  ['Related phenomenon', 'Name a related phenomenon that shares the same physics or mathematics and say how.'],
  ['What are the assumptions?', 'List the assumptions in my model, which matter most, and how each can fail.'],
  ['Where does the model break?', 'Say where this model stops working and what would replace it.'],
  ['Give me the full explanation', 'Give a complete, careful explanation of the phenomenon, including the model, the mathematics, limits and what remains uncertain.'],
] as [string, string][]).map(([label, ask]) => ({ label, prompt: `${GUARD}${ask}\n\n${c}` }));

const Link = ({ s }: { s: Source }) => s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> : <>{s.title}</>;
function SourceCard({ s }: { s: Source }) {
  return <li><details><summary><b>{s.title}</b> · Tier {s.tier} · {s.incorporation.replace(/-/g, ' ')}</summary>
    <dl>{([['Author', s.author], ['Publisher', s.publisher], ['URL', s.url || '(none confirmed)'], ['Subjects', s.subjects.join(', ')], ['Level', s.level], ['Type', s.type], ['Licence', s.licence], ['Permitted use', s.permitted], ['Attribution', s.attribution], ['Accessed', s.accessed], ['Verified', s.verified], ['Sections', s.sections.join('; ') || '—'], ['Indexing', s.indexing.replace(/-/g, ' ')], ['Incorporation', s.incorporation.replace(/-/g, ' ')], ['Notes', s.notes]] as [string, string][]).filter(r => r[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{k === 'URL' && s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{v}</a> : v}</dd></div>)}</dl></details></li>;
}
function Sources() {
  const [docs, setDocs] = useState<Doc[]>([]); const [form, setForm] = useState({ title: '', author: '', licence: '', text: '', ok: false }); const [q, setQ] = useState(''); const [msg, setMsg] = useState('');
  const load = () => db.docs.toArray().then(l => setDocs(l.filter(d => d.kind !== 'book'))); useEffect(() => { load(); }, []);
  const add = async () => { const sections = sectionize(form.text); await db.docs.add({ id: uid(), title: form.title.trim(), author: form.author.trim(), licence: form.licence.trim(), note: '', text: form.text, sections, createdAt: Date.now() }); setForm({ title: '', author: '', licence: '', text: '', ok: false }); setMsg(`Added with ${sections.length} sections found.`); load(); };
  return <><Head title="Sources" line="Where ideas come from, what each source permits, and what was actually checked." /><a className="back" href="#/mathematized">← Back</a>
    <p>Only links and bibliographic facts are stored for published sources. Nothing is copied from them. Statuses say what was verified on the access date.</p>
    {([1, 2, 3, 4] as const).map(t => <section key={t}><h2>Tier {t}: {['The book', 'The companion website', 'Open and reference collections', 'Other collections and your own documents'][t - 1]}</h2><ul className="rows">{byTier(t).map(s => <SourceCard key={s.id} s={s} />)}</ul></section>)}
    <section><h2>Your documents</h2><p className="muted">If you hold a lawful copy of a book or have your own notes, paste plain text or load a .txt/.md file. It stays on this device, is searchable here and is included in your backups.</p>
      <label className="field"><span>Title</span><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
      <label className="field"><span>Author</span><input value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} /></label>
      <label className="field"><span>Licence or how you obtained it</span><input value={form.licence} onChange={e => setForm({ ...form, licence: e.target.value })} /></label>
      <label className="field"><span>Load a text file</span><input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={async e => { const f = e.target.files?.[0]; if (f) setForm({ ...form, title: form.title || f.name.replace(/\.\w+$/, ''), text: await f.text() }); }} /></label>
      <Area label="Or paste text" value={form.text} onChange={v => setForm({ ...form, text: v })} rows={5} />
      <label><input type="checkbox" checked={form.ok} onChange={e => setForm({ ...form, ok: e.target.checked })} /> I may lawfully use this text (my own, openly licensed, or a copy I own).</label>
      <div className="bar"><button className="primary" disabled={!form.ok || !form.title.trim() || form.text.trim().length < 20} onClick={add}>Add document</button> <small role="status">{msg}</small></div>
      {docs.length > 0 && <><label className="field"><span>Search your documents</span><input value={q} onChange={e => setQ(e.target.value)} /></label>
        <ul className="rows">{docs.map(d => <li key={d.id}><b>{d.title}</b> <span>{d.author} · {d.sections.length} sections · {d.text.length.toLocaleString()} characters · {d.licence}</span>
          {q.trim().length > 1 && searchDoc(d.text, d.sections, q).map((h, i) => <p key={i}><b>{h.section}</b>: {h.snippet}</p>)}
          <button onClick={async () => { if (confirm(`Remove “${d.title}” from this device?`)) { await db.docs.delete(d.id); load(); } }}>Remove</button></li>)}</ul></>}</section></>;
}
function Network({ route }: { route: Route }) {
  const c = route.q.get('c'); const con = c ? conceptById(c) : undefined;
  return <><Head title="Knowledge network" line="Phenomena linked through the ideas they share." /><a className="back" href="#/mathematized">← Back</a>
    <p>{phenomena.length} phenomena · {concepts.length} concepts ({concepts.filter(x => x.kind === 'physics').length} physical, {concepts.filter(x => x.kind === 'maths').length} mathematical) · {equationSet.length} equations · {physSims.length + 5} simulations/models · {registry.length} sources.</p>
    {con ? <section><h2>{con.name} <small>({con.kind})</small></h2><p>{con.blurb}</p><ul className="rows">{phenomena.filter(p => p.concepts.includes(con.id)).map(p => <li key={p.id}><button className="row" onClick={() => open('mathematized', { e: p.id })}><b>{p.title}</b><span>{p.theme}</span></button></li>)}</ul><a href="#/mathematized/network">All concepts</a></section>
      : <ul className="rows">{concepts.map(x => <li key={x.id}><a href={`#/mathematized/network?c=${x.id}`}><b>{x.name}</b><span>{x.kind === 'maths' ? 'mathematical' : 'physical'} · {phenomena.filter(p => p.concepts.includes(x.id)).length} phenomena · {x.blurb}</span></a></li>)}</ul>}</>;
}
const rooms: Record<string, string> = {
  'Mechanics': 'Things that move, fall and bounce.', 'Rotation': 'Spin, balance and the strange behaviour of turning things.', 'Waves & sound': 'Ripples, notes and everything that oscillates.',
  'Optics': 'Light bending, bouncing and fooling the eye.', 'Heat & diffusion': 'How warmth and smells wander.', 'Fluids & matter': 'Sand, water and things in between.',
  'Cities & crowds': 'Queues, jams, buses and the maths of many people.', 'Money & growth': 'Doubling, compounding and the surprise of exponentials.', 'Living things': 'Why animals are the sizes and speeds they are.',
  'Food & kitchen': 'Cooking, cooling and the physics on your counter.', 'Sport & play': 'Luck, skill and what streaks really mean.', 'Puzzles & pattern': 'Questions answered by looking at structure.',
  'Music & language': 'Ratios, pitch and the shape of sound.', 'Chance & systems': 'Randomness, spread and surprise.',
};
const dayIndex = () => Math.floor(Date.now() / 86400000);
function Wonder({ p, again }: { p: Phenomenon; again: () => void }) {
  const sim = p.sim ? simById(p.sim) : undefined; const o = sim ? sim.run(defaults(sim)) : undefined;
  return <section className="wonder" aria-label="A wonder to begin with"><p className="kicker">A question to wonder at</p><h2>{p.title}</h2><p className="hook">{hooks[p.id]}</p>
    {o && (o.grid ? <Grid g={o.grid} /> : <Chart o={o} />)}
    <p className="muted">{p.theme} · {'●'.repeat(p.level)}{'○'.repeat(3 - p.level)}</p>
    <div className="bar"><button className="primary" onClick={() => open('mathematized', { e: p.id })}>Begin this question</button><button onClick={again}>Another wonder</button></div></section>;
}
function Home() {
  const [q, setQ] = useState(''); const pool = phenomena.filter(p => p.sim && simById(p.sim)); const [pick, setPick] = useState(dayIndex() % pool.length); const searching = q.trim().length > 0;
  const list = phenomena.filter(p => (p.title + p.question + (hooks[p.id] ?? '') + p.concepts.join(' ')).toLowerCase().includes(q.toLowerCase()));
  const Card = ({ p }: { p: Phenomenon }) => <li><button className="card" onClick={() => open('mathematized', { e: p.id })}><b>{p.title}</b><span>{hooks[p.id]}</span><small>{'●'.repeat(p.level)}{'○'.repeat(3 - p.level)}</small></button></li>;
  return <><Head title="Life Mathematized" line="Ordinary life is stranger than it looks. Ask, guess, model, test." />
    <Wonder p={pool[pick]} again={() => setPick(Math.floor(Math.random() * pool.length))} />
    <div className="bar"><a href="#/mathematized/curiosities">Curiosities from the wider world</a><a href="#/mathematized/network">Knowledge network</a><a href="#/mathematized/pylab">Python workshop</a><a href="#/mathematized/sources">Sources</a><button onClick={() => open('mathematized', { e: 'own' })}>Model something of your own</button></div>
    {!searching && <section className="room"><h2>Guided paths</h2><p className="muted">Short steps, one idea each. Guess first, then see what the model says.</p><ul className="cards">{paths.map(g => <li key={g.id}><button className="card" onClick={() => open('mathematized', { e: 'path:' + g.id })}><b>{g.title}</b><span>{g.hook}</span><small>{g.screens.length} steps · {g.theme}</small></button></li>)}</ul></section>}
    <label className="field"><span>Search the questions</span><input value={q} onChange={e => setQ(e.target.value)} /></label>
    {searching ? <ul className="cards">{list.map(p => <Card key={p.id} p={p} />)}</ul> : themes.map(t => <section key={t} className="room"><h2>{t}</h2><p className="muted">{rooms[t] ?? ''}</p><ul className="cards">{phenomena.filter(p => p.theme === t).map(p => <Card key={p.id} p={p} />)}</ul></section>)}
    {searching && !list.length && <p className="muted">Nothing matches. Try a different word, or model something of your own.</p>}
    <Past game="mathematized" heading="Your experiments" /></>;
}
const topics = ['Fermi problem', 'Zipf\'s law', 'Benford\'s law', 'Braess\'s paradox', 'Simpson\'s paradox', 'Friendship paradox', 'Inspection paradox', 'Birthday problem', 'Coupon collector\'s problem', 'Kleiber\'s law', 'Allometry', 'Traffic wave', 'Lotka–Volterra equations', 'Dunbar\'s number', 'Phyllotaxis', 'Mpemba effect', 'Buffon\'s needle problem', 'Galton board', 'Wisdom of the crowd', 'Bullwhip effect', 'Tragedy of the commons', 'Regression toward the mean', 'Seven Bridges of Königsberg', 'Rule of 72', 'Square–cube law'];
interface Wiki { title: string; description?: string; extract: string; url: string }
async function wiki(path: string): Promise<Wiki> {
  const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/${path}`); if (!r.ok) throw new Error(String(r.status));
  const j = await r.json(); return { title: j.title, description: j.description, extract: j.extract, url: j.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(j.title)}` };
}
function Curiosities() {
  const [w, setW] = useState<Wiki | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [topic, setTopic] = useState(''), [cands, setCands] = useState<Scored[]>([]);
  const ai = useAsk();
  const go = async (path: string) => { setBusy(true); setErr(''); setCands([]); try { setW(await wiki(path)); } catch { setW(null); setErr('Could not find or reach that Wikipedia article. This page needs a connection; everything else in the app works offline.'); } setBusy(false); };
  const find = () => w && ai.run(async signal => {
    const r = await ask(buildPrompt(w.title, w.extract), { json: true, system: SYSTEM_PROMPT, signal }); const c = rank(parseCandidates(r.text));
    if (!c.length) throw new Error('The reply could not be read as questions. Try again.'); setCands(c);
  });
  const begin = (c: Scored) => open('mathematized', { e: 'own', k: stash.put(toSeed(c, { title: w!.title, url: w!.url })) });
  return <><Head title="Curiosities" line="Strange things from the wider world, to turn into models." /><a className="back" href="#/mathematized">← Back</a>
    <p>Articles are fetched live from Wikipedia’s official interface when you ask, shown with credit, and never copied into your saved work. Pick a topic, type your own, or be surprised.</p>
    <div className="bar"><button className="primary" disabled={busy} onClick={() => go('random/summary')}>Surprise me</button>
      <input aria-label="Any Wikipedia topic" placeholder="Any Wikipedia topic" value={topic} onChange={e => setTopic(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && topic.trim()) go(`summary/${encodeURIComponent(topic.trim().replace(/ /g, '_'))}`); }} />
      <button disabled={busy || !topic.trim()} onClick={() => go(`summary/${encodeURIComponent(topic.trim().replace(/ /g, '_'))}`)}>Open topic</button></div>
    <p>{topics.map(t => <button key={t} className="chip" disabled={busy} onClick={() => go(`summary/${encodeURIComponent(t.replace(/ /g, '_'))}`)}>{t}</button>)}</p>
    <p role="status">{busy ? 'Fetching…' : err}</p>
    {w && <article className="wonder"><h2>{w.title}</h2>{w.description && <p className="muted">{w.description}</p>}<p>{w.extract}</p>
      <p><small>Text from the Wikipedia article “{w.title}” by Wikipedia’s editors (<a href={w.url} target="_blank" rel="noopener noreferrer">article and full history</a>), under the <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> licence. Shown as retrieved.</small></p>
      <div className="bar"><button onClick={() => open('mathematized', { e: 'own', t: w.title, s: w.url })}>Model this myself</button>
        {getKey() ? <button className="primary" disabled={ai.busy} onClick={find}>Find questions in this</button> : <a href="#/settings">Add a free Groq key to find questions here</a>}
        <a href={w.url} target="_blank" rel="noopener noreferrer">Read the whole article</a></div>
      {getKey() && <small>“Find questions” sends this article’s summary to Groq, using your key. The questions it returns are AI-generated and unverified.</small>}
      <p role="status">{ai.busy ? 'Thinking up questions…' : ''}</p><p role="alert">{ai.error}</p></article>}
    {cands.length > 0 && <section aria-label="Candidate questions"><h2>Questions worth modelling</h2><p className="muted">AI-generated from the article and general knowledge, unverified. The score is a checklist of how ready a question is to model; it does not measure how interesting it is.</p>
      <ul className="cards">{cands.map((c, i) => <li key={i}><div className="card" style={{ cursor: 'default' }}><b>{c.question}</b><span>{c.strange}</span>
        <small>Ready to model: {c.score}/6 · {c.modelType}</small>
        <details><summary>Quantities, estimate and a check at home</summary><ul>{c.quantities.map((q, k) => <li key={k}>{q.name} ({q.unit || 'units?'}), {q.role}</li>)}</ul><p><b>Rough estimate:</b> {c.estimate}</p><p><b>Check at home:</b> {c.homeCheck}</p><p><b>Unsure about:</b> {c.uncertainty}</p><p><small>Inspired by: {c.fromArticle}</small></p>
          <ul>{c.checks.map(k => <li key={k.label}>{k.ok ? '✓' : '✗'} {k.label}</li>)}</ul></details>
        <button className="primary" onClick={() => begin(c)}>Begin this question</button></div></li>)}</ul></section>}</>;
}
function ModelCard({ e, update }: { e: any; update: (p: any) => void }) {
  const card = { ...emptyCard(), ...(e.data.card ?? {}) }; const [problems, setProblems] = useState<string[]>([]);
  const make = () => { const r = pythonSkeleton(card); setProblems(r.problems); if (r.code) update({ data: { code: r.code } }); };
  return <details><summary><b>Formal model card, then Python</b></summary>
    <p className="muted">Write the model down precisely. If it is complete, the app can turn it into a first Python simulation you can read and change. The formal card is where hidden assumptions show up.</p>
    {cardFields.map(f => <Area key={f.k} label={f.label} hint={f.hint} value={card[f.k]} onChange={v => update({ data: { card: { ...card, [f.k]: v } } })} rows={f.rows} />)}
    <div className="bar"><button className="primary" onClick={make}>Make Python from my card</button>{e.data.code === undefined && <button onClick={() => update({ data: { code: lessons[5].code } })}>Or start from a blank simulation</button>}<a href="#/mathematized/pylab">Python lessons</a></div>
    {problems.length > 0 && <ul role="alert">{problems.map(p => <li key={p}>{p}</li>)}</ul>}
    {e.data.code !== undefined && <PyEditor code={e.data.code} onChange={v => update({ data: { code: v } })} Chart={Chart} label="Your simulation (saved with this notebook)" />}</details>;
}
const Stage = ({ n, title, children, open: o = false }: { n: number; title: string; children: React.ReactNode; open?: boolean }) => <details open={o}><summary><b>{n}. {title}</b></summary>{children}</details>;

export default function Mathematized({ route }: { route: Route }) {
  if (route.id === 'sources') return <Sources />;
  if (route.id === 'network') return <Network route={route} />;
  if (route.id === 'curiosities') return <Curiosities />;
  if (route.id === 'pylab') return <PyLessons lesson={route.q.get('l')} Chart={Chart} seeded={stash.take<string>(route.q.get('k'))} />;
  if (!route.id) return <Home />;
  const seed = () => {
    const key = route.q.get('e'); const gp = key?.startsWith('path:') ? pathById(key.slice(5)) : undefined;
    if (gp) return { game: 'mathematized', activity: 'Guided path', title: gp.title, data: { encounter: key, path: gp.id, step: 0, answers: {}, hints: {} } };
    const p = key ? phenomenonById(key) : undefined; if (!p && key !== 'own') return null;
    const st = stash.take<ReturnType<typeof toSeed>>(route.q.get('k'));
    const s = p?.sim ? simById(p.sim) : undefined;
    return { game: 'mathematized', activity: p?.theme ?? 'Own model', title: p?.title ?? st?.title ?? route.q.get('t') ?? 'My own phenomenon', data: { encounter: key, ...(st ? { question: st.question, variables: st.variables, curiosity: st.curiosity, seedNotes: st.seedNotes } : {}), question: st?.question ?? p?.question ?? (route.q.get('t') ? `What could be modelled in “${route.q.get('t')}”? Name a quantity, how it changes, and what limits it.` : ''), ...(route.q.get('s') ? { curiosity: { title: route.q.get('t'), url: route.q.get('s'), licence: 'CC BY-SA 4.0 (Wikipedia)' } } : {}), params: s ? defaults(s) : Object.fromEntries(legacy[key!]?.sliders.map(x => [x[0], x[5]]) ?? []), conclusion: '' } };
  };
  return <Session key={route.id} id={route.id} seed={seed}>{(e, update) => {
    if (e.data.path) { const gp = pathById(e.data.path); if (gp) return <><Head title={gp.title} line={`Guided path · ${gp.theme}`} /><PathPlayer path={gp} data={e.data} update={update} Chart={Chart} Grid={Grid} /></>; }
    const p = phenomenonById(e.data.encounter), ps = p?.sim ? simById(p.sim) : undefined, lg = legacy[e.data.encounter];
    const thought = ['variables', 'assumptions', 'model', 'conjecture', 'physics'].filter(k => e.data[k]?.trim()).length >= 2;
    const rel = p ? related(p) : [];
    return <><Head title={e.title} line={p ? `${p.theme} · original question` : 'Your phenomenon'} />
      {p && hooks[p.id] && <section className="wonder" aria-label="First look"><p className="hook">{hooks[p.id]}</p>{ps && (() => { const o = ps.run({ ...defaults(ps), ...(e.data.params ?? {}) }); return <>{o.grid ? <Grid g={o.grid} /> : <Chart o={o} />}<p className="muted">The model’s first picture. What surprises you? Guess below before you explore.</p></>; })()}</section>}
      {e.data.seedNotes && <details open><summary>{e.data.seedNotes.label}</summary><p>{e.data.seedNotes.strange}</p><p><b>Possible model:</b> {e.data.seedNotes.modelType}. <b>Rough estimate:</b> {e.data.seedNotes.estimate}</p><p><b>Check at home:</b> {e.data.seedNotes.homeCheck}</p><p><b>Unsure about:</b> {e.data.seedNotes.uncertainty}</p></details>}
      <nav aria-label="Stages" className="bar">{['Question', 'Conjecture', 'Investigate', 'Physics', 'Mathematise', 'Experiment', 'Go further', 'Reflect'].map(s => <span className="chip" key={s}>{s}</span>)}</nav>
      <p className="muted">The stages are a guide, not a path. Open any of them in any order.</p>
      <Stage n={1} title="Question" open>{p ? <blockquote>{p.question}</blockquote> : <Area label="Your question" value={e.data.question} onChange={v => update({ data: { question: v } })} rows={2} />}</Stage>
      <Stage n={2} title="Initial conjecture" open><Area label="What do you think happens, and why?" hint="A guess you can be wrong about is better than none." value={e.data.conjecture} onChange={v => update({ data: { conjecture: v } })} rows={3} />
        <label className="field"><span>How sure are you?</span><select value={e.data.confidence ?? ''} onChange={ev => update({ data: { confidence: ev.target.value } })}><option value="">Not stated</option><option>Wild guess</option><option>Reasonable hunch</option><option>Fairly sure</option></select></label></Stage>
      <Stage n={3} title="Investigate" open><Area label="What do you notice, and what would you vary?" value={e.data.investigate} onChange={v => update({ data: { investigate: v } })} rows={3} />
        {ps ? <SimPanel id={ps.id} data={e.data} update={update} /> : lg ? <section><h3>Disturb it</h3>{lg.sliders.map(([k, l, min, max, step]) => <label className="field" key={k}><span>{l}: {e.data.params[k]}</span><input type="range" min={min} max={max} step={step} value={e.data.params[k]} onChange={ev => update({ data: { params: { ...e.data.params, [k]: +ev.target.value } } })} /></label>)}{lg.render(e.data.params)}</section> : <p className="muted">This phenomenon has no built-in simulation; the experiment stage is where it is tested.</p>}</Stage>
      <Stage n={4} title="Understand the physics"><Area label="Which physical principles apply?" value={e.data.physics} onChange={v => update({ data: { physics: v } })} rows={3} />
        {p && <p>Ideas involved: {p.concepts.map(c => <a key={c} className="chip" href={`#/mathematized/network?c=${c}`}>{conceptById(c)?.name}</a>)}</p>}
        {p && (thought ? <details><summary>One possible treatment</summary><p>{p.treatment}</p>{p.caution && <p><b>Caution:</b> {p.caution}</p>}</details> : <p className="muted">A possible treatment opens once you have written two of: conjecture, physics, variables, assumptions, representation.</p>)}</Stage>
      <Stage n={5} title="Mathematise"><details><summary>Modelling guidance</summary><ol><li>Name every quantity and give its unit.</li><li>Decide what to ignore, and say so.</li><li>Check units on both sides of every equation.</li><li>Test limiting cases (zero, very large, very small).</li><li>Start with the simplest model; add one effect at a time.</li><li>Compare with data; ask which assumption fails first.</li></ol></details>
        {p && <p>Candidate equations: {p.equations.map(q => <code key={q} style={{ marginRight: '.8rem' }}>{q}</code>)}<br />Candidate models: {p.models.join('; ')}</p>}
        {steps.map(([k, l]) => <Area key={k} label={l} value={e.data[k]} onChange={v => update({ data: { [k]: v } })} rows={2} />)}
        <ModelCard e={e} update={update} /></Stage>
      <Stage n={6} title="Experiment">{p && <p><b>A suggestion:</b> {p.experiment}</p>}<Area label="Your plan, measurements and results" value={e.data.experimentResults} onChange={v => update({ data: { experimentResults: v } })} rows={3} /></Stage>
      <Stage n={7} title="Go further">{p && <p>{p.further}</p>}{rel.length > 0 && <><p>Related phenomena:</p><ul>{rel.map(r => <li key={r.q.id}><a href={`#/mathematized/network?c=${r.shared[0]}`}>{r.q.title}</a> <small>(shares {r.shared.map(c => conceptById(c)?.name).join(', ')})</small></li>)}</ul></>}<Area label="Your own extensions" value={e.data.further} onChange={v => update({ data: { further: v } })} rows={2} /></Stage>
      <Stage n={8} title="Reflect"><Area label="What do you conclude? Was your conjecture right?" value={e.data.conclusion} onChange={v => update({ data: { conclusion: v } })} />
        <ul><li>Which assumption, if false, would overturn the conclusion?</li><li>Do your predictions follow from the model, or from what you already believed?</li><li>What entirely different representation could be used?</li></ul>{p && <p>Where it breaks: {p.breaks}</p>}<p className="muted">Use the reflection box below to add anything else, then keep it in the Archive.</p></Stage>
      <section><h3>Provenance and sources</h3>{p ? <><p>Origin: {p.provenance.kind === 'legacy-original' ? 'earlier release of this app' : 'original wording written for this app'}. Author: {p.provenance.author}. {p.provenance.note}</p>
          <p>Verbatim, paraphrased or inspired: <b>original / independent</b>. It is not quoted from, and not attributed to, Jearl Walker or any book. Edition, chapter and page: not applicable.</p>{p.topicNote && <p>{p.topicNote}</p>}
          <p>Further reading, as links only: {['openstax-up', 'mit-ocw', 'phet', 'hyperphysics', 'flying-circus-2e'].map(id => registry.find(s => s.id === id)!).map((s, i) => <span key={s.id}>{i ? ' · ' : ''}<Link s={s} /></span>)}. <a href="#/mathematized/sources">Licences and status</a></p></> : e.data.curiosity ? <p>Prompted by the Wikipedia article “{e.data.curiosity.title}” (<a href={e.data.curiosity.url} target="_blank" rel="noopener noreferrer">link</a>), licensed {e.data.curiosity.licence}. Only the title and link are stored here. Your own reasoning below is yours.</p> : <p>Your own question. Sources are yours to record in the notes above.</p>}</section>
      <Assist data={e.data} update={update} actions={actions(ctx(e, p))} />
    </>;
  }}</Session>;
}
