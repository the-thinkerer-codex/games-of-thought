import { useEffect, useState } from 'react';
import { db, uid, type Doc } from '../../core/db';
import { Head, open } from '../../ui/kit';
import { go } from '../../core/router';
import { htmlToText, parseGutenberg, type Parsed } from './book';

export const GUTENBERG = 'Project Gutenberg ebook (public domain in the United States; check the rules where you live)';
export const useBooks = () => { const [list, set] = useState<Doc[]>([]); const load = () => db.docs.toArray().then(l => set(l.filter(d => d.kind === 'book').sort((a, b) => b.createdAt - a.createdAt))); useEffect(() => { load(); }, []); return [list, load] as const; };

export function Library({ books, reload }: { books: Doc[]; reload: () => void }) {
  const [p, setP] = useState<Parsed | null>(null), [meta, setMeta] = useState({ title: '', author: '' }), [msg, setMsg] = useState('');
  const pick = async (f?: File) => {
    if (!f) return; setMsg('');
    try {
      const raw = await f.text(); const text = /\.html?$/i.test(f.name) || /^\s*<(!doctype|html)/i.test(raw) ? htmlToText(raw) : raw;
      const parsed = parseGutenberg(text);
      if (parsed.body.length < 2000) { setMsg('That file is too short to be a book. Use the “Plain Text UTF-8” or “HTML” version from Project Gutenberg.'); return; }
      setP(parsed); setMeta({ title: parsed.title || f.name.replace(/\.[^.]+$/, ''), author: parsed.author });
    } catch { setMsg('Could not read that file.'); }
  };
  const save = async () => { if (!p) return; await db.docs.add({ id: uid(), kind: 'book', title: meta.title.trim() || 'Untitled', author: meta.author.trim(), licence: GUTENBERG, note: '', text: p.body, sections: p.sections, createdAt: Date.now() }); setP(null); setMsg('Added to your library on this device.'); reload(); };
  return <section><h2>Your library</h2>
    <p className="muted">Bring a book you are reading from Project Gutenberg (the Plain Text or HTML file). It is kept only on this device and is never uploaded. EPUB files are not supported yet.</p>
    <label className="field"><span>Add a book file (.txt or .html)</span><input type="file" accept=".txt,.html,.htm,text/plain,text/html" onChange={e => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
    <p role="status">{msg}</p>
    {p && <div className="room"><h3>Check what was found</h3>
      <label className="field"><span>Title</span><input value={meta.title} onChange={e => setMeta({ ...meta, title: e.target.value })} /></label>
      <label className="field"><span>Author</span><input value={meta.author} onChange={e => setMeta({ ...meta, author: e.target.value })} /></label>
      <p>{p.sections.length} sections found, about {Math.round(p.body.length / 5800)} thousand words.</p>
      <details><summary>See the section titles</summary><ol>{p.sections.slice(0, 80).map((s, i) => <li key={i}>{s.title}</li>)}</ol></details>
      <div className="bar"><button className="primary" onClick={save}>Add to library</button><button onClick={() => setP(null)}>Cancel</button></div></div>}
    {books.length > 0 && <ul className="rows">{books.map(b => <li key={b.id}><a href={`#/psychodrama/book?b=${b.id}`}><b>{b.title}</b><span>{b.author} · {b.sections.length} sections</span></a></li>)}</ul>}</section>;
}

export function BookPage({ id }: { id: string }) {
  const [b, setB] = useState<Doc | null | undefined>(undefined), [done, setDone] = useState<Record<number, { enc: string; n: number }>>({});
  useEffect(() => { db.docs.get(id).then(d => setB(d && d.kind === 'book' ? d : null)); db.encounters.where('game').equals('psychodrama').toArray().then(l => { const m: Record<number, { enc: string; n: number }> = {}; for (const e of l) if (e.data.bookId === id && typeof e.data.ch === 'number') m[e.data.ch] = { enc: e.id, n: Object.values<any>(e.data.readings ?? {}).filter(r => r.locked).length }; setDone(m); }); }, [id]);
  if (b === undefined) return <p className="muted">Opening…</p>;
  if (!b) return <p>That book is not in your library. <a href="#/psychodrama">Back</a></p>;
  const start = (i: number) => done[i] ? go(`/psychodrama/${done[i].enc}`) : open('psychodrama', { b: id, ch: String(i) });
  return <><Head title={b.title} line={b.author || 'Unknown author'} /><a className="back" href="#/psychodrama">← Back</a>
    <div className="bar"><a className="chip" href={`#/psychodrama/characters?b=${id}`}>Character profiles</a><a className="chip" href="#/psychodrama/guide">Learn the framework</a>
      <button onClick={async () => { if (confirm(`Remove “${b.title}” from this device? Your readings stay, but the text is deleted.`)) { await db.docs.delete(id); go('/psychodrama'); } }}>Remove book</button></div>
    <p className="muted"><small>Text from Project Gutenberg, kept on this device only. Choose a section, read it in passages, and name what moves each character.</small></p>
    <ol className="rows" style={{ listStyle: 'none', padding: 0 }}>{b.sections.map((s, i) => <li key={i}><button className="row" onClick={() => start(i)}><b>{s.title || `Section ${i + 1}`}</b><span>{done[i] ? `${done[i].n} readings locked · continue` : 'Not started'}</span></button></li>)}</ol></>;
}
