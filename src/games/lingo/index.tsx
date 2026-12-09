import { useState } from 'react';
import type { Route } from '../../core/router';
import { Area, Head, Past, Session, open } from '../../ui/kit';
import { Assist } from '../../ui/assist';
import { lineages, type Lineage } from './words';

export default function Lingo({ route }: { route: Route }) {
  const [own, setOwn] = useState('');
  if (!route.id) return <><Head title="Lingo-lineages" line="Tracing the lives of words, and how language shapes the way we live." />
    <p className="muted">An older meaning is not a truer one. It is another angle from which to look.</p>
    <ul className="rows">{lineages.map(l => <li key={l.word}><button className="row" onClick={() => open('lingo', { w: l.word })}><b>{l.word}</b><span>{l.stages[0][1]}</span></button></li>)}</ul>
    <form className="bar" onSubmit={e => { e.preventDefault(); if (own.trim()) open('lingo', { own: own.trim() }); }}><input aria-label="A word of your own" placeholder="A word of your own" value={own} onChange={e => setOwn(e.target.value)} /><button>Investigate it</button></form>
    <Past game="lingo" heading="Your investigations" /></>;
  const seed = () => {
    const l = lineages.find(x => x.word === route.q.get('w')); const o = route.q.get('own'); if (!l && !o) return null;
    return { game: 'lingo', activity: l ? 'Curated lineage' : 'Your investigation', title: l?.word ?? o!, data: { word: l?.word ?? o, lineage: l ?? null } };
  };
  return <Session key={route.id} id={route.id} seed={seed}>{(e, update) => {
    const l: Lineage | null = e.data.lineage, word: string = e.data.word;
    const field = (k: string, label: string, hint?: string) => <Area label={label} hint={hint} value={e.data[k]} onChange={v => update({ data: { [k]: v } })} rows={3} />;
    return <><Head title={word} line={l ? l.now : 'An investigation of your own.'} />
      {l ? <><h2>The Lineage</h2><small>Etymological record</small><ol className="lineage">{l.stages.map(([a, b]) => <li key={a}><b>{a}</b><br />{b}</li>)}</ol>
        <p><a href={l.source[1]} target="_blank" rel="noreferrer">{l.source[0]}</a></p>
        <h2>The Transformation</h2><small>Documented change, summarised</small><p>{l.change}</p><small>Philosophical interpretation, open to dispute</small><p>{l.interpretation}</p></>
        : <><p><a href={`https://www.etymonline.com/search?q=${encodeURIComponent(word)}`} target="_blank" rel="noreferrer">Search the Online Etymology Dictionary</a> · <a href={`https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`} target="_blank" rel="noreferrer">Wiktionary</a></p>
          {field('now', 'Contemporary usage')}{field('history', 'Documented history', 'Only what a source states.')}{field('sources', 'Sources')}{field('speculation', 'Your speculation', 'Kept apart from the record.')}</>}
      <h2>The Present</h2>{field('present', 'What does this word assume when you use it?')}
      <h2>The Consequence</h2>{l && <><small>A question, not a finding</small><blockquote>{l.consequence}</blockquote></>}{field('consequence', 'How might it shape expectation, relationship or behaviour?')}
      <h2>The Alternative</h2>{l && <p>{l.alternative}</p>}{field('alternative', 'Say the same experience in another vocabulary')}
      <h2>The Reflection</h2>{field('changed', 'Has your understanding changed? It is fine if it has not.')}
      <Assist data={e.data} update={update} actions={[{ label: 'Discuss this word', prompt: `Discuss the history and present connotations of the word “${word}”. Label established etymology, documented semantic change, contemporary usage, interpretation and speculation separately; cite sources; avoid the etymological fallacy.\nMy reflections: ${[e.data.present, e.data.consequence, e.data.alternative, e.data.changed].filter(Boolean).join('\n')}` }, { label: 'Related words to compare', prompt: `Suggest three words whose histories illuminate “${word}” by contrast. State how certain each etymological claim is and which dictionary I should check.` }]} /></>;
  }}</Session>;
}
