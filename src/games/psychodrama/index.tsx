import type { ReactElement } from 'react';
import type { Route } from '../../core/router';
import { Area, Head, Past, Session, open } from '../../ui/kit';
import { Assist } from '../../ui/assist';
import { cases } from './cases';

export default function Psychodrama({ route }: { route: Route }) {
  if (!route.id) return <><Head title="The Psychodrama" line="Entering the minds of fictional characters." />
    <p className="muted">Understand the character, examine the psychology, and never mistake an interpretation for the whole truth. Cases reveal the plot.</p>
    <ul className="rows">{cases.map(c => <li key={c.id}><button className="row" onClick={() => open('psychodrama', { c: c.id })}><b>{c.character}</b><span>{c.author}, {c.work}</span></button></li>)}</ul><Past game="psychodrama" heading="Your interpretations" /></>;
  const seed = () => { const c = cases.find(x => x.id === route.q.get('c')); return c ? { game: 'psychodrama', activity: `${c.author}, ${c.work}`, title: c.character, data: { case: c, stage: 0 } } : null; };
  return <Session key={route.id} id={route.id} seed={seed}>{(e, update) => {
    const c: (typeof cases)[number] = e.data.case, stage: number = e.data.stage;
    const field = (k: string, label: string, hint?: string) => <Area label={label} hint={hint} value={e.data[k]} onChange={v => update({ data: { [k]: v } })} />;
    const stages: [string, ReactElement][] = [
      ['The Case', <><p>{c.synopsis}</p>{c.quote && <blockquote>“{c.quote}”</blockquote>}<p className="muted">{c.context}</p></>],
      ['First Impressions', field('first', 'Your first interpretation', 'What might this character really want?')],
      ['Deeper Examination', <>{c.questions.map((q, i) => <div key={q}>{field('q' + i, q)}</div>)}
        {([['What the text establishes', c.established], ['What can reasonably be inferred', c.inferred], ['What remains speculative', c.speculative]] as const).map(([h, l]) => <details key={h}><summary>{h}</summary><ul>{l.map(x => <li key={x}>{x}</li>)}</ul></details>)}</>],
      ['Alternative Readings', <>{c.readings.map(([n, t]) => <p key={n}><b>{n}.</b> {t}</p>)}{field('against', 'Which reading most threatens yours, and what in the text supports it?')}</>],
      ['Psychological Lenses', <><p className="muted">Lenses suggest; they do not diagnose. Each leaves something out.</p>{c.lenses.map(([n, t]) => <p key={n}><b>{n}.</b> {t}</p>)}{field('lens', 'Which lens illuminates, and which distorts?')}</>],
      ['Reconsideration', <>{e.data.first && <blockquote>{e.data.first}</blockquote>}{field('second', 'What would you now revise, defend or abandon?')}</>],
      ['Literary Reflection', <><blockquote>{c.closing}</blockquote>{field('literary', 'What does this predicament reveal?')}
        <Assist data={e.data} update={update} actions={[{ label: 'Discuss my reading', prompt: `Discuss my reading of ${c.character} in ${c.work} by ${c.author}. Separate what the text establishes from inference and speculation, offer rival readings, and do not diagnose.\n\nFirst: ${e.data.first ?? ''}\nRevised: ${e.data.second ?? ''}\nReflection: ${e.data.literary ?? ''}` }, { label: 'Argue against me', prompt: `Make the strongest textual case against my interpretation of ${c.character} in ${c.work} by ${c.author}. Mark speculation, invent no quotations, do not diagnose. My reading: ${[e.data.first, e.data.second].filter(Boolean).join(' / ')}` }]} /></>],
    ];
    return <><Head title={c.character} line={`${c.work} · ${c.author} · ${c.year}`} />
      {stages.slice(0, stage + 1).map(([name, body]) => <section key={name}><h2>{name}</h2>{body}</section>)}
      {stage < stages.length - 1 && <div className="bar"><button className="primary" onClick={() => update({ data: { stage: stage + 1 } })}>Continue: {stages[stage + 1][0]}</button><small>Or stop here. A brief encounter is complete too.</small></div>}</>;
  }}</Session>;
}
