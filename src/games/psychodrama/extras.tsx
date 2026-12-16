import { useEffect, useState } from 'react';
import { db, type Encounter } from '../../core/db';
import { Head, useMine } from '../../ui/kit';
import { byId, groups, ingredients, inGroup } from './ingredients';
import { aggregate, topN, type CharProfile } from './profile';
import { gradePick, vignettes } from './primer';

const bar = (v: number, max: number) => <span aria-hidden style={{ display: 'inline-block', height: '.6rem', width: `${Math.max(2, (v / (max || 1)) * 100)}%`, background: 'var(--accent)', borderRadius: 3 }} />;
export function Characters({ bookId }: { bookId: string }) {
  const [ps, setPs] = useState<CharProfile[] | null>(null), [sel, setSel] = useState(0);
  useEffect(() => { db.encounters.where('game').equals('psychodrama').toArray().then((l: Encounter[]) => setPs(aggregate(l, bookId))); }, [bookId]);
  const p = ps?.[sel];
  return <><Head title="Character profiles" line="What you have found driving each character, across the book." /><a className="back" href={`#/psychodrama/book?b=${bookId}`}>← Back to the book</a>
    {ps === null && <p className="muted">Loading…</p>}
    {ps && !ps.length && <p>No locked readings yet. Read a section, name who is moved and what drives them, and press “Lock my reading”. Profiles build from those.</p>}
    {ps && ps.length > 0 && <><div className="bar">{ps.map((c, i) => <button key={c.name} className={'chip' + (i === sel ? ' on' : '')} aria-pressed={i === sel} onClick={() => setSel(i)}>{c.name} ({c.passages})</button>)}</div>
      {p && <><h2>{p.name}</h2><p className="muted">{p.passages} locked reading{p.passages === 1 ? '' : 's'}. This shows your interpretations, not a fact about the book.</p>
        <h3>By group</h3><ul className="rows">{groups.map(g => <li key={g.id}><div className="row" style={{ display: 'grid', gridTemplateColumns: '8rem 1fr 2rem', gap: '.5rem', alignItems: 'center' }}><span>{g.id}</span>{bar(p.byGroup[g.id], Math.max(...Object.values(p.byGroup)))}<small>{p.byGroup[g.id]}</small></div></li>)}</ul>
        <h3>Strongest ingredients</h3><ol>{topN(p, 5).map(([id, n]) => <li key={id}><b>{byId(id)!.name}</b> ({byId(id)!.group}), weight {n}</li>)}</ol>
        {p.byChapter.length > 1 && <><h3>How it shifts across sections</h3><ul>{p.byChapter.map(c => <li key={c.ch}><b>{c.title || `Section ${c.ch + 1}`}:</b> {c.top.map(id => byId(id)!.name).join(', ')}</li>)}</ul></>}
        <details><summary>Ingredients you have never named for {p.name} ({p.unused.length})</summary><p className="muted">A prompt to look again, not a list of things the text must contain.</p><p>{p.unused.map(id => byId(id)!.name).join(', ')}</p></details></>}</>}</>;
}

export function Primer({ e, update }: { e: Encounter; update: (p: any) => void }) {
  const i: number = e.data.i ?? 0, ans: Record<string, { picks: string[]; checked?: boolean }> = e.data.ans ?? {}, v = vignettes[i];
  const done = i >= vignettes.length;
  const sel = (ans[v?.id]?.picks ?? []) as string[], checked = !!ans[v?.id]?.checked;
  const setA = (a: { picks: string[]; checked?: boolean }) => update({ data: { ans: { ...ans, [v.id]: a } } });
  if (done) { const g = vignettes.map(x => gradePick(x, ans[x.id]?.picks ?? [])); return <><Head title="Practice" line="Recognising ingredients in clear examples." />
    <p>You matched the main ingredient in <b>{g.filter(x => x === 'primary').length}</b> of {vignettes.length} examples, and a defensible alternative in <b>{g.filter(x => x === 'accepted').length}</b> more.</p>
    <p className="muted">These examples were written with obvious cues. Real books bury them in longer scenes and mix several at once, so go on to your own book.</p>
    <div className="bar"><a className="chip" href="#/psychodrama">Go to my library</a><button onClick={() => update({ data: { i: 0, ans: {} } })}>Practise again</button></div></>; }
  return <><Head title="Practice" line="Name what moves the character. One defensible reading per example." />
    <p className="muted" role="status">Example {i + 1} of {vignettes.length}</p>
    <blockquote>{v.text}</blockquote>
    <p><b>Which ingredient is doing the most work? You may choose up to two.</b></p>
    {groups.map(g => <details key={g.id} open><summary>{g.id}</summary><div>{inGroup(g.id).map(x => <button key={x.id} className={'chip' + (sel.includes(x.id) ? ' on' : '')} aria-pressed={sel.includes(x.id)} disabled={checked || (!sel.includes(x.id) && sel.length >= 2)} onClick={() => setA({ picks: sel.includes(x.id) ? sel.filter(s => s !== x.id) : [...sel, x.id] })}>{x.name}</button>)}</div></details>)}
    {!checked ? <div className="bar"><button className="primary" disabled={!sel.length} onClick={() => setA({ picks: sel, checked: true })}>Check</button></div> : <>
      <p role="status"><b>{({ primary: 'Yes, that is the main ingredient I see. ', accepted: 'A defensible reading, though not the one I rate highest. ', other: 'Not the one I see here. ' })[gradePick(v, sel)]}</b>{v.why}</p>
      <p className="muted">My main reading: <b>{byId(v.primary)!.name}</b>. Also defensible: {v.accept.filter(a => a !== v.primary).map(a => byId(a)!.name).join(', ') || 'none'}.</p>
      <div className="bar"><button className="primary" onClick={() => update({ data: { i: i + 1 } })}>{i === vignettes.length - 1 ? 'Finish' : 'Next example →'}</button></div></>}</>;
}
export const _all = ingredients;

/** Every psychodrama record, with a way to delete it. Deleting also removes it from the Archive of Wonder. */
export function Readings() {
  const list = useMine('psychodrama'), [gone, setGone] = useState<string[]>([]);
  const shown = list.filter(e => !gone.includes(e.id));
  if (!shown.length) return null;
  return <section><h2>Your readings</h2><ul className="rows">{shown.slice(0, 40).map(e => <li key={e.id} style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
    <a href={`#/psychodrama/${e.id}`} style={{ flex: 1 }}><b>{e.title}</b><span>{e.activity} · {new Date(e.updatedAt).toLocaleDateString()}{e.kept ? ' · kept' : ''}</span></a>
    <button aria-label={`Delete ${e.title}`} onClick={async () => { if (confirm(`Delete “${e.title}” and everything you wrote in it? ${e.kept ? 'It will also leave the Archive of Wonder. ' : ''}This cannot be undone.`)) { await db.encounters.delete(e.id); setGone(g => [...g, e.id]); } }}>Delete</button></li>)}</ul></section>;
}
