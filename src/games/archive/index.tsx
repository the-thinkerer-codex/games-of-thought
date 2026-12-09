import { useEffect, useState } from 'react';
import { db, type Encounter } from '../../core/db';
import { download, makeBackup, restoreBackup, toMarkdown } from '../../core/backup';
import { games } from '../../core/registry';
import { Head } from '../../ui/kit';
import { useAsk } from '../../ui/assist';
import { ask, getKey } from '../../core/ai';

const name = (s: string) => games.find(g => g.slug === s)?.name ?? s;
export default function Archive() {
  const [all, setAll] = useState<Encounter[]>([]); const [q, setQ] = useState(''); const [game, setGame] = useState(''); const [tag, setTag] = useState(''); const [drafts, setDrafts] = useState(false); const [msg, setMsg] = useState('');
  const [links, setLinks] = useState(''); const ai = useAsk();
  const load = () => db.encounters.orderBy('updatedAt').reverse().toArray().then(setAll);
  useEffect(() => { void load(); }, []);
  const shown = all.filter(e => e.kept !== drafts && (!game || e.game === game) && (!tag || e.tags.includes(tag)) &&
    JSON.stringify([e.title, e.activity, e.reflection, e.tags, e.data], (k, v) => k === 'image' ? undefined : v).toLowerCase().includes(q.toLowerCase()));
  const today = new Date().toISOString().slice(0, 10);
  return <><Head title="Archive of Wonder" line="A quiet place for what you wished to keep." />
    <div className="bar"><button aria-pressed={!drafts} onClick={() => setDrafts(false)}>Kept</button><button aria-pressed={drafts} onClick={() => setDrafts(true)}>Not yet kept</button></div>
    <div className="bar"><input placeholder="Search" aria-label="Search the archive" value={q} onChange={e => setQ(e.target.value)} />
      <select aria-label="Filter by game" value={game} onChange={e => setGame(e.target.value)}><option value="">All games</option>{games.filter(g => g.slug !== 'archive').map(g => <option key={g.slug} value={g.slug}>{g.name}</option>)}</select>
      <select aria-label="Filter by tag" value={tag} onChange={e => setTag(e.target.value)}><option value="">All tags</option>{[...new Set(all.flatMap(e => e.tags))].sort().map(t => <option key={t}>{t}</option>)}</select></div>
    {!shown.length && <p className="muted">Nothing here yet. Keep an encounter from any game and it will wait for you.</p>}
    <ul className="rows">{shown.map(e => <li key={e.id}><a href={`#/${e.game}/${e.id}`}><b>{e.title}</b><span>{name(e.game)} · {e.activity} · {new Date(e.updatedAt).toLocaleDateString()}</span>{e.reflection && <span>{e.reflection.slice(0, 140)}</span>}{e.tags.length > 0 && <span>{e.tags.join(' · ')}</span>}</a>
      <button onClick={async () => { if (confirm(`Permanently delete “${e.title}”?`)) { await db.encounters.delete(e.id); await load(); } }}>Delete</button></li>)}</ul>
    {getKey() && shown.length > 1 && <section><button disabled={ai.busy} onClick={() => ai.run(async signal => {
      const items = shown.slice(0, 15).map(e => `- ${name(e.game)}: ${e.title}. ${e.reflection || e.data.text || e.data.present || e.data.first || e.data.conclusion || ''}`.slice(0, 300)).join('\n');
      setLinks((await ask(`Find two or three unexpected but defensible connections among these saved encounters, and pose one question they raise together.\n${items}`, { signal })).text); })}>{ai.busy ? 'Looking…' : 'Find connections (AI)'}</button>
      <p><small>Sends titles and short reflections of up to 15 shown entries to Groq. The reply is not saved.</small></p><p role="alert">{ai.error}</p>{links && <p className="reply">{links}</p>}</section>}
    <h2>Take it with you</h2><p className="muted">Everything lives only in this browser. Export a backup now and then.</p>
    <div className="bar"><button className="primary" onClick={async () => download(`games-of-thought-${today}.json`, JSON.stringify(await makeBackup()))}>Full backup (JSON)</button>
      <button disabled={!shown.length} onClick={() => download(`archive-${today}.md`, toMarkdown(shown), 'text/markdown')}>Export shown (Markdown)</button></div>
    <label className="field"><span>Restore a backup</span><small>Merges with what is here. Nothing is overwritten.</small><input type="file" accept=".json" onChange={async e => {
      const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
      try { const r = await restoreBackup(JSON.parse(await f.text())); setMsg(`Added ${r.added}, kept ${r.copied} differing records as copies, ${r.unchanged} already present.`); await load(); }
      catch (x) { setMsg(x instanceof SyntaxError ? 'That file is not valid JSON.' : (x as Error).message); } }} /></label>
    <p role="status">{msg}</p></>;
}
