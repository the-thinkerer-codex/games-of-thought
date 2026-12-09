import { useEffect, useState } from 'react';
import { db, uid, type Word } from '../../core/db';
import type { Route } from '../../core/router';
import { Area, Head, Past, Session, open, useMine } from '../../ui/kit';
import { Assist, useAsk } from '../../ui/assist';
import { ask, getKey } from '../../core/ai';
import { findLegacyReversed, importWords, makeChallenge, observe, practice, readExport, leastFirst, starter, usesWord, type Table } from './logic';
import { byGroup, groups, guide, library, levels, sourceNote, type Device, type Level } from './devices';

const starterWords = starter.map(([term, definition]) => ({ term, definition }));
const useWords = () => {
  const [w, set] = useState<Word[] | null>(null);
  const load = () => db.words.orderBy('term').toArray().then(set);
  useEffect(() => { void load(); }, []);
  return [w, load] as const;
};

export default function Wordiverse({ route }: { route: Route }) {
  if (route.id === 'vocabulary') return <Vocabulary />;
  if (route.id === 'recall') return <Recall />;
  if (route.id === 'devices') return <Devices />;
  if (route.id) return <Writing route={route} />;
  return <Home />;
}
function Home() {
  const [words] = useWords(); const mine = useMine('wordiverse');
  const [level, setLevel] = useState<Level>('Stretching'); const [focus, setFocus] = useState('');
  const { busy, error, run } = useAsk();
  const used = practice(mine);
  const pool = () => !words?.length ? starterWords : words.length >= 4 ? words : [...words, ...starterWords];
  const draft = () => makeChallenge(pool(), { level, focus: focus || undefined, ...used });
  const start = (c: object) => open('wordiverse', { c: JSON.stringify(c) });
  const daily = () => {
    let n = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''));
    start(makeChallenge(pool(), { level }, () => { n = (n * 48271) % 2147483647; return n / 2147483647; }));
  };
  const invent = () => run(async signal => {
    const c = draft();
    const r = await ask(`Invent a poem exercise that teaches these rhetorical devices: ${c.devices.join(', ')}. It uses the words ${c.words.map(w => w.term).join(', ')}. Difficulty: ${level}. Reply as JSON with keys "theme" (a short evocative subject), "form" (a poetic form with a line count) and "constraint" (one precise stipulation that forces thoughtful use of the first device).`, { json: true, signal });
    const j = JSON.parse(r.text);
    if (![j.theme, j.form, j.constraint].every(v => typeof v === 'string' && v)) throw new Error('The reply was incomplete. Please try again.');
    start({ ...c, theme: j.theme, form: j.form, constraint: j.constraint, ai: r.model });
  });
  return <><Head title="Wordiverse" line="Poems that put your words and your rhetoric to work." />
    <label className="field"><span>Difficulty</span><select value={level} onChange={e => setLevel(e.target.value as Level)}>{Object.entries(levels).map(([k, v]) => <option key={k} value={k}>{k}: {v.words} words, {v.devices} device{v.devices > 1 ? 's' : ''}{v.constraint ? ', one extra rule' : ''}</option>)}</select></label>
    <label className="field"><span>Device to practise</span><select value={focus} onChange={e => setFocus(e.target.value)}><option value="">Choose for me (least practised first, from all {library.length})</option>{byGroup.map(g => <optgroup key={g.key} label={g.name}>{g.devices.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}</optgroup>)}</select></label>
    <div className="bar"><button className="primary" disabled={!words} onClick={() => start(draft())}>New poem challenge</button>
      <button disabled={!words} onClick={daily}>Today’s invitation</button>
      {getKey() && <button disabled={!words || busy} onClick={invent}>{busy ? 'Inventing…' : 'Invent one with AI'}</button>}</div>
    <p role="alert">{error}</p>
    <p className="muted">{words?.length ? `Drawing on your ${words.length} words, least used first.` : 'Using a starter list until you add your own words.'}</p>
    <p><a href="#/wordiverse/vocabulary">Vocabulary and Anki import →</a><br /><a href="#/wordiverse/recall">Recall practice: word ⇄ meaning →</a><br /><a href="#/wordiverse/devices">The device studio →</a></p>
    <Past game="wordiverse" heading="Your poems" /></>;
}
function Card({ d, used, onWrite }: { d: Device; used: ReturnType<typeof practice>; onWrite?: () => void }) {
  return <details><summary>{d.name}{used.deviceUse[d.name] ? ` · in ${used.deviceUse[d.name]} poem${used.deviceUse[d.name] > 1 ? 's' : ''}` : ''}{used.verdicts[d.name] ? ` · last: ${used.verdicts[d.name].toLowerCase()}` : ''}</summary>
    {d.aliases.length > 0 && <small>Also: {d.aliases.join(', ')}</small>}<p>{d.means}</p><blockquote>{d.example}</blockquote>
    <p><b>Effect:</b> {d.effect}</p><p><b>Stipulation:</b> {d.stipulation}</p>{d.watch && <p><b>Watch for:</b> {d.watch}</p>}
    {d.related.length > 0 && <p><b>Related:</b> {d.related.join(', ')}</p>}
    <small>{sourceNote(d)}{groups[d.group].url && <> <a href={groups[d.group].url!} target="_blank" rel="noreferrer">Source page</a></>}</small>
    {onWrite && <p><button onClick={onWrite}>Write a poem with {d.name.toLowerCase()}</button></p>}</details>;
}
function Devices() {
  const mine = useMine('wordiverse'); const [words] = useWords(); const used = practice(mine); const [q, setQ] = useState('');
  const match = (d: Device) => !q || [d.name, ...d.aliases, d.means].join(' ').toLowerCase().includes(q.toLowerCase());
  return <><a className="back" href="#/wordiverse">← Back</a><Head title="The device studio" line={`${library.length} figures to learn, then make work.`} />
    <p className="muted">Organised by the functional groupings of <a href="https://rhetoric.byu.edu/" target="_blank" rel="noreferrer">Silva Rhetoricae</a> (Gideon O. Burton, BYU, CC BY 3.0). Definitions and examples here are written for this app.</p>
    <input aria-label="Search devices" placeholder="Search devices" value={q} onChange={e => setQ(e.target.value)} />
    {byGroup.map(g => ({ ...g, devices: g.devices.filter(match) })).filter(g => g.devices.length).map(g => <section key={g.key}><h2>{g.name}</h2>
      {g.devices.map(d => <Card key={d.name} d={d} used={used} onWrite={() => open('wordiverse', { c: JSON.stringify(makeChallenge(words!.length >= 4 ? words! : [...words!, ...starterWords], { level: 'Gentle', focus: d.name, ...used })) })} />)}</section>)}</>;
}
function Writing({ route }: { route: Route }) {
  const seed = () => {
    try {
      const c = JSON.parse(route.q.get('c') ?? '');
      return { game: 'wordiverse', activity: 'Poem', title: `On ${c.theme}`, data: { challenge: c, text: '', submissions: [] } };
    } catch { return null; }
  };
  return <Session key={route.id} id={route.id} seed={seed}>{(e, update) => {
    const c = e.data.challenge, text: string = e.data.text;
    const subs: { at: number; text: string; notes: string[] }[] = e.data.submissions;
    const brief = `Form: ${c.form || 'free'}. Theme: ${c.theme}. Set words: ${c.words.map((w: any) => `${w.term} (${w.definition})`).join('; ')}. Devices to practise: ${c.devices.join(', ')}. Extra rule: ${c.constraint || 'none'}.\n\nMy poem:\n${text || '(nothing written yet)'}`;
    return <><Head title={e.title} line={`Write ${c.form || 'a poem'} on ${c.theme}.`} />
      {c.ai && <small>Theme, form and extra rule invented by AI ({c.ai}).</small>}
      <h3>Your words</h3>{c.words.map((w: any) => <details key={w.term}><summary><span className={'chip' + (usesWord(text, w.term) ? ' on' : '')}>{w.term}{usesWord(text, w.term) ? ' ✓' : ''}</span></summary>{w.definition || 'No definition stored.'}</details>)}
      <h3>Stipulations</h3><ol>{c.devices.map((d: string) => <li key={d}><b>{d}.</b> {guide[d]?.stipulation}
        <details><summary>How {d.toLowerCase()} works</summary><p>{guide[d]?.means}</p><blockquote>{guide[d]?.example}</blockquote><p><b>Effect:</b> {guide[d]?.effect}</p><small>{guide[d]?.watch}</small>{guide[d]?.related.length ? <p><small>Related: {guide[d].related.join(', ')}</small></p> : null}</details></li>)}
        {c.constraint && <li><b>Extra rule.</b> {c.constraint}</li>}</ol>
      <div className="editor"><Area label="Your poem" value={text} onChange={v => update({ data: { text: v } })} rows={14} /></div>
      <small>{text.split('\n').filter(l => l.trim()).length} lines · {text.trim() ? text.trim().split(/\s+/).length : 0} words</small>
      <div className="bar"><button className="primary" disabled={!text.trim() || subs.at(-1)?.text === text}
        onClick={() => update({ data: { submissions: [...subs, { at: Date.now(), text, notes: observe(text, c.words) }] } })}>Submit this version</button></div>
      {subs.map((s, i) => <details key={s.at} open={i === subs.length - 1}><summary>Version {i + 1} · {new Date(s.at).toLocaleString()}</summary>
        <p style={{ whiteSpace: 'pre-wrap' }}>{s.text}</p><h3>Mechanical observations</h3><ul>{s.notes.map(n => <li key={n}>{n}</li>)}</ul>
        <small>Automatic counts of surface features, not literary judgement.</small></details>)}
      {subs.length > 0 && <><h3>Did each device land?</h3>
        {c.devices.map((d: string) => <div key={d}><Area label={`${d}: which line carries it, and what does it do?`} value={e.data['where_' + d]} onChange={v => update({ data: { ['where_' + d]: v } })} rows={2} />
          <div className="bar">{['Landed', 'Partly', 'Not yet'].map(v => <button key={v} aria-pressed={e.data['verdict_' + d] === v} onClick={() => update({ data: { ['verdict_' + d]: v } })}>{v}</button>)}</div></div>)}</>}
      <Assist data={e.data} update={update} actions={[
        { label: 'Critique my poem', prompt: `Critique this practice poem. For each device, quote the line that attempts it, say honestly whether it is truly that device and what it achieves, and explain any miss. Then comment on whether each set word is used precisely, on imagery and structure, and give one revision exercise. Preserve my voice.\n\n${brief}` },
        { label: 'Teach me these devices', prompt: `Teach me ${c.devices.join(' and ')} for writing a poem on ${c.theme}: how each works, two fresh examples you write yourself, a common mistake, and a five-minute drill. Do not write my poem.\n\n${brief}` },
        { label: 'A nudge, not a line', prompt: `I am stuck. Ask me three pointed questions and suggest one angle of approach. Do not write any lines of the poem.\n\n${brief}` },
      ]} />
    </>;
  }}</Session>;
}
function Vocabulary() {
  const [words, load] = useWords();
  const [q, setQ] = useState(''); const [tag, setTag] = useState('');
  const [table, setTable] = useState<Table | null>(null); const [cols, setCols] = useState([0, 1]);
  const [msg, setMsg] = useState(''); const [edit, setEdit] = useState<Word | null>(null);
  const file = async (f?: File) => {
    if (!f) return;
    if (/\.apkg$/i.test(f.name)) return setMsg('.apkg is not supported yet. In Anki choose Export → Notes in Plain Text.');
    const t = readExport(await f.text()); if (!t.rows.length) return setMsg('No rows found in that file.');
    const a = Math.max(0, t.columns.findIndex((_, i) => i !== t.tagCol && !['deck', 'notetype', 'guid'].includes(t.columns[i])));
    setTable(t); setCols([a, t.columns.findIndex((c, i) => i > a && i !== t.tagCol && !['deck', 'notetype', 'guid'].includes(c))]); setMsg('');
  };
  const [skipRev, setSkipRev] = useState(true); const [legacy, setLegacy] = useState<Word[] | null>(null);
  const preview = table ? importWords(table, cols[0], cols[1], skipRev) : null;
  const doImport = async () => {
    const have = new Set((await db.words.toArray()).map(w => w.term.toLowerCase() + '\u0000' + w.definition.toLowerCase()));
    const r = importWords(table!, cols[0], cols[1], skipRev);
    const fresh = r.words.filter(w => !have.has(w.term.toLowerCase() + '\u0000' + w.definition.toLowerCase()));
    await db.words.bulkAdd(fresh.map(w => ({ ...w, id: uid(), source: 'import', createdAt: Date.now() })));
    setMsg(`Imported ${fresh.length} words. Left out: ${r.skippedReversed} reversed cards, ${r.skippedEmpty} with an empty front, ${r.skippedDuplicate + r.words.length - fresh.length} already present.`); setTable(null); await load();
  };
  const tags = [...new Set(words?.flatMap(w => w.tags))].sort();
  const shown = words?.filter(w => (!tag || w.tags.includes(tag)) && (w.term + ' ' + w.definition + ' ' + Object.values(w.fields).join(' ')).toLowerCase().includes(q.toLowerCase())) ?? [];
  return <><a className="back" href="#/wordiverse">← Back</a><Head title="Vocabulary" line="Your own words." />
    <label className="field"><span>Import a CSV, TSV or Anki text export</span><input type="file" accept=".csv,.tsv,.txt,.apkg" onChange={e => { void file(e.target.files?.[0]); e.target.value = ''; }} /></label>
    {table && <section><p>{table.rows.length} rows found.</p><ul>{table.notes.map(n => <li key={n}>{n}</li>)}</ul>
      {['Term', 'Definition'].map((l, k) => <label className="field" key={l}><span>{l} comes from</span><select value={cols[k]} onChange={e => setCols(cols.map((c, i) => i === k ? +e.target.value : c))}>
        {k === 1 && <option value={-1}>(none)</option>}{table.columns.map((c, i) => <option key={i} value={i}>{c}: {(table.rows[0][i] ?? '').slice(0, 40)}</option>)}</select></label>)}
      <label className="bar"><input type="checkbox" checked={skipRev} onChange={e => setSkipRev(e.target.checked)} /><span>Skip reversed cards (Meaning → Word). Recommended for Anki “Basic (and reversed card)” decks.</span></label>
      <p><b>{preview?.words.length}</b> words will be imported{preview && preview.skippedReversed > 0 ? `; ${preview.skippedReversed} reversed cards will be skipped` : ''}. The Back field is kept as the definition and is never imported as a word.</p>
      <div className="bar"><button className="primary" onClick={doImport}>Import</button><button onClick={() => setTable(null)}>Cancel</button></div></section>}
    <p role="status">{msg}</p>
    {words && !legacy && findLegacyReversed(words).length > 0 && <p className="notice">Your list seems to contain {findLegacyReversed(words).length} entries from an earlier import that are really meanings, not words. <button onClick={() => setLegacy(findLegacyReversed(words))}>Review them</button></p>}
    {legacy && <section><h3>{legacy.length} entries that look like reversed cards</h3><p className="muted">Each one is another entry’s meaning. Nothing is deleted until you confirm. Words you added or edited by hand are never listed.</p>
      <ul className="rows">{legacy.slice(0, 6).map(w => <li key={w.id}><span>{w.term.slice(0, 110)}</span></li>)}</ul>
      <div className="bar"><button className="primary" onClick={async () => { await db.words.bulkDelete(legacy.map(w => w.id)); setMsg(`Removed ${legacy.length} reversed entries.`); setLegacy(null); await load(); }}>Remove these {legacy.length}</button><button onClick={() => setLegacy(null)}>Keep everything</button></div></section>}
    <div className="bar"><button onClick={() => setEdit({ id: uid(), term: '', definition: '', fields: {}, tags: [], source: 'manual', createdAt: Date.now() })}>Add a word</button>
      <input placeholder="Search" aria-label="Search vocabulary" value={q} onChange={e => setQ(e.target.value)} />
      {tags.length > 0 && <select aria-label="Filter by tag" value={tag} onChange={e => setTag(e.target.value)}><option value="">All tags</option>{tags.map(t => <option key={t}>{t}</option>)}</select>}</div>
    {edit && <form onSubmit={async ev => { ev.preventDefault(); if (!edit.term.trim()) return; await db.words.put({ ...edit, tags: edit.tags.filter(Boolean) }); setEdit(null); await load(); }}>
      <label className="field"><span>Term</span><input required value={edit.term} onChange={e => setEdit({ ...edit, term: e.target.value })} /></label>
      <Area label="Definition" value={edit.definition} onChange={v => setEdit({ ...edit, definition: v })} rows={3} />
      <label className="field"><span>Tags (space separated)</span><input value={edit.tags.join(' ')} onChange={e => setEdit({ ...edit, tags: e.target.value.split(' ') })} /></label>
      {Object.keys(edit.fields).length > 0 && <details><summary>Original imported fields</summary>{Object.entries(edit.fields).map(([k, v]) => <p key={k}><b>{k}:</b> {v}</p>)}</details>}
      <div className="bar"><button className="primary">Save word</button><button type="button" onClick={() => setEdit(null)}>Cancel</button>
        <button type="button" onClick={async () => { if (confirm('Delete this word?')) { await db.words.delete(edit.id); setEdit(null); await load(); } }}>Delete</button></div></form>}
    <p className="muted">{shown.length} shown{shown.length > 200 ? ' (first 200 listed; search to narrow)' : ''}</p>
    <ul className="rows">{shown.slice(0, 200).map(w => <li key={w.id}><button className="row" onClick={() => { setEdit(w); scrollTo(0, 0); }}><b>{w.term}</b><span>{w.definition}</span><span>{w.tags.join(' · ')}</span></button></li>)}</ul></>;
}
function Recall() {
  const [words, load] = useWords(); const [current, setCurrent] = useState<string>(); const [show, setShow] = useState(false); const [active, setActive] = useState(true); const [missed, setMissed] = useState<Word[]>([]);
  if (!words) return null;
  const own = words.filter(w => w.definition);
  const pool: Word[] = own.length ? own : starterWords.map((w, i) => ({ ...w, id: 'starter' + i, fields: {}, tags: [], source: 'starter', createdAt: 0 }));
  const w = pool.find(x => x.id === current) ?? leastFirst(pool, x => x.recall?.strength ?? 0, 1)[0];
  if (!current) setCurrent(w.id);
  const answer = async (knew: boolean) => {
    if (own.length) await db.words.update(w.id, { recall: { strength: knew ? (w.recall?.strength ?? 0) + 1 : 0, last: Date.now() } });
    if (!knew) setMissed(m => [w, ...m.filter(x => x.id !== w.id)].slice(0, 4));
    const rest = pool.filter(x => x.id !== w.id);
    setCurrent(leastFirst(rest.length ? rest : pool, x => (x.recall?.strength ?? 0), 1)[0].id); setShow(false); await load();
  };
  return <><a className="back" href="#/wordiverse">← Back</a><Head title="Recall" line={active ? 'From meaning to word.' : 'From word to meaning.'} />
    <blockquote>{active ? w.definition : w.term}</blockquote>{show && <h2>{active ? w.term : w.definition}</h2>}
    <div className="bar">{show ? <><button className="primary" onClick={() => answer(true)}>I knew it</button><button onClick={() => answer(false)}>Not yet</button></> : <button className="primary" onClick={() => setShow(true)}>Reveal</button>}
      <button onClick={() => { setActive(!active); setShow(false); }}>Switch direction</button></div>
    {missed.length > 0 && <p><button onClick={() => open('wordiverse', { c: JSON.stringify(makeChallenge([...missed], { level: 'Exacting' })) })}>Write a poem with the {missed.length === 1 ? 'word' : `${missed.length} words`} that escaped you</button></p>}
    <small>Words you miss return sooner. This sits beside Anki and does not change your Anki scheduling.</small></>;
}
