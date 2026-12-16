import { Past, Session, Head, open } from '../../ui/kit';
import type { Route } from '../../core/router';
import { CaseList, CaseSession, caseSeed } from './legacy';
import { cases } from './cases';
import { BookPage, Library, useBooks } from './books';
import { BookSession } from './reader';
import { Characters, Guide, Primer } from './extras';

export default function Psychodrama({ route }: { route: Route }) {
  const [books, reload] = useBooks();
  if (route.id === 'guide') return <Guide />;
  if (route.id === 'book') return <BookPage id={route.q.get('b') ?? ''} />;
  if (route.id === 'characters') return <Characters bookId={route.q.get('b') ?? ''} />;
  if (!route.id) return <><Head title="The Psychodrama" line="Reading the motives behind a character’s moves." />
    <p>Bring a classic you are reading. Read it in passages, name what is moving each character using the Motivational-Ingredient Framework, back it with lines from the text, and watch each character’s profile grow across the book.</p>
    <div className="bar"><button className="primary" onClick={() => open('psychodrama', { m: 'primer' })}>New to the framework? Practise first</button><a className="chip" href="#/psychodrama/guide">The framework</a></div>
    <Library books={books} reload={reload} />
    <details><summary>Earlier case studies ({cases.length})</summary><CaseList /></details>
    <Past game="psychodrama" heading="Your readings" /></>;
  const seed = () => {
    const b = route.q.get('b'), ch = route.q.get('ch');
    if (b && ch !== null) return { game: 'psychodrama', activity: 'Book reading', title: 'Reading', data: { mode: 'book', bookId: b, ch: +ch, p: 0, readings: {} } };
    if (route.q.get('m') === 'primer') return { game: 'psychodrama', activity: 'Practice', title: 'Practice with the ingredients', data: { mode: 'primer', i: 0, ans: {} } };
    return null;
  };
  return <Session key={route.id} id={route.id} seed={route.q.get('c') ? () => caseSeed(route) : seed}>{(e, update) =>
    e.data.mode === 'book' ? <BookSession e={e} update={update} /> : e.data.mode === 'primer' ? <Primer e={e} update={update} /> : <CaseSession e={e} update={update} />}</Session>;
}
