import { useEffect, useState } from 'react';
import { db, type Encounter } from '../../core/db';
import { Head } from '../../ui/kit';
import { byId, FRAMEWORK_CITE, groups, ingredients, inGroup } from './ingredients';
import { aggregate, topN, type CharProfile } from './profile';
import { gradePick, vignettes } from './primer';

export function Guide() {
  return <><Head title="The framework" line="Stories as mixtures of motivational ingredients." /><a className="back" href="#/psychodrama">← Back</a>
    <p>The Motivational-Ingredient Framework proposes that stories hold our attention because they carry cues that switch on evolved motivational mechanisms: fear of a predator, the pull of a mate, anger at a cheat, tenderness toward a child. Each feature that does this is an <b>ingredient</b>, and a story is a mix of them. The authors catalogue the ingredients in six groups and rate works for how much of each they contain.</p>
    <p>In this game you use the ingredients as a <b>vocabulary for reading</b>: what moves this character in this moment, and what does the scene stir in me? That is an interpretation, not a measurement, and two careful readers can differ.</p>
    <section className="room"><h2>Read this first</h2><ul>
      <li>The ingredient names and groups here follow the authors’ <b>April 2025 preprint (44 ingredients)</b>. The published paper lists <b>48</b> in the same six groups, and I could not read the four additions. Treat this list as a close but possibly incomplete version.</li>
      <li>The one-line meanings and the “look for” cues are <b>my own wording</b> as teaching aids. They are not the authors’ codebook. For their exact definitions, go to the paper and its site.</li>
      <li>The authors’ site notes that its scores for most works are language-model outputs and may be wrong; only the works in their paper’s Table 2 were checked by the authors. Nothing here is an answer key either.</li>
      <li>An ingredient is not a diagnosis of a character, and a character’s stated reason may differ from what the story engages.</li></ul></section>
    {groups.map(g => <section key={g.id}><h2>{g.id} <small className="muted">{inGroup(g.id).length}</small></h2><p className="muted">{g.blurb}</p>
      <ul className="rows">{inGroup(g.id).map(i => <li key={i.id}><div className="row"><b>{i.name}</b><span>{i.means}</span><small>Look for: {i.lookFor.join('; ')}.</small></div></li>)}</ul></section>)}
    <p><small>{FRAMEWORK_CITE}. Home site: <a href="https://motivational-ingredients.com/" target="_blank" rel="noopener noreferrer">motivational-ingredients.com</a>.</small></p></>;
}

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
