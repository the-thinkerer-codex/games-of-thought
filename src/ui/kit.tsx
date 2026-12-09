import { useEffect, useState, type ReactNode } from 'react';
import { db, uid, type Encounter } from '../core/db';
import { go } from '../core/router';
import { useEncounter, type Seed, type Patch } from '../core/useEncounter';

export function Area({ label, hint, value, onChange, rows = 4 }: { label: string; hint?: string; value?: string; onChange: (v: string) => void; rows?: number }) {
  return <label className="field"><span>{label}</span>{hint && <small>{hint}</small>}
    <textarea rows={rows} value={value ?? ''} onChange={e => onChange(e.target.value)} /></label>;
}
export const Head = ({ title, line, children }: { title: string; line: string; children?: ReactNode }) =>
  <header className="head"><h1>{title}</h1><p className="line">{line}</p>{children}</header>;

export function useMine(game: string) {
  const [list, set] = useState<Encounter[]>([]);
  useEffect(() => { db.encounters.where('game').equals(game).toArray().then(l => set(l.sort((a, b) => b.updatedAt - a.updatedAt))); }, [game]);
  return list;
}
export function Past({ game, heading = 'Return to' }: { game: string; heading?: string }) {
  const list = useMine(game);
  if (!list.length) return null;
  return <section><h2>{heading}</h2><ul className="rows">{list.slice(0, 12).map(e =>
    <li key={e.id}><a href={`#/${game}/${e.id}`}><b>{e.title}</b><span>{e.activity} · {new Date(e.updatedAt).toLocaleDateString()}{e.kept ? ' · kept' : ''}</span></a></li>)}</ul></section>;
}
export const open = (game: string, params: Record<string, string>) => go(`/${game}/${uid()}?${new URLSearchParams(params)}`);

/** Frame shared by every activity: autosave status, keeping, tags and reflection. */
export function Session({ id, seed, children }: { id: string; seed: () => Seed | null; children: (e: Encounter, update: (p: Patch) => void) => ReactNode }) {
  const { enc, update, status } = useEncounter(id, seed);
  const [tags, setTags] = useState<string | null>(null);
  if (enc === undefined) return <p className="muted">Opening…</p>;
  if (!enc) return <p>That encounter could not be found. <a href="#/">Return to the Arcade</a></p>;
  return <article>
    <a className="back" href={`#/${enc.game}`}>← Back</a>
    {children(enc, update)}
    <section className="keep">
      <Area label="Reflection (optional)" value={enc.reflection} onChange={v => update({ reflection: v })} rows={3} />
      <label className="field"><span>Tags (optional, comma separated)</span>
        <input value={tags ?? enc.tags.join(', ')} onChange={e => { setTags(e.target.value); update({ tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }); }} onBlur={() => setTags(null)} /></label>
      <div className="bar">
        <button className="primary" aria-pressed={enc.kept} onClick={() => update({ kept: !enc.kept })}>{enc.kept ? '✓ In the Archive of Wonder' : 'Keep in Archive of Wonder'}</button>
        <small role="status">{status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved on this device' : status === 'error' ? 'Could not save. Copy your text before leaving.' : ''}</small>
      </div>
    </section>
  </article>;
}
export function copy(text: string) { return navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('no clipboard')); }

/** Honest AI bridge: no key, no backend. The user carries a prompt to an assistant and may paste the reply back. */
export function AskElsewhere({ prompt, value, onChange }: { prompt: string; value?: string; onChange: (v: string) => void }) {
  const [msg, set] = useState('');
  return <details><summary>Seek a second reading from an AI assistant (optional)</summary>
    <p className="muted">This app has no built-in AI. Copy the prompt into an assistant you use, then paste its reply here. It is stored separately from your own work.</p>
    <textarea readOnly rows={5} value={prompt} aria-label="Prompt to copy" />
    <button onClick={() => copy(prompt).then(() => set('Copied'), () => set('Select the text above and copy it'))}>Copy prompt</button> <small>{msg}</small>
    <Area label="Pasted reply (AI-generated, unverified)" value={value} onChange={onChange} rows={6} />
  </details>;
}
