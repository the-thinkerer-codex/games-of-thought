import { db, uid, type Encounter, type Word, type Doc, type GotDB } from './db';

export const BACKUP_VERSION = 1;
export async function makeBackup(d: GotDB = db) {
  return { app: 'games-of-thought', version: BACKUP_VERSION, exportedAt: new Date().toISOString(),
    encounters: await d.encounters.toArray(), words: await d.words.toArray(), docs: await d.docs.toArray() };
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Restore merges. A record that differs from a local one is added as a copy; nothing is overwritten. */
export async function restoreBackup(json: unknown, d: GotDB = db) {
  const b = json as { app?: string; version?: number; encounters?: Encounter[]; words?: Word[]; docs?: Doc[] };
  if (b?.app !== 'games-of-thought' || !Array.isArray(b.encounters) || !Array.isArray(b.words))
    throw new Error('This file is not a Games of Thought backup.');
  if ((b.version ?? 0) > BACKUP_VERSION) throw new Error('This backup comes from a newer version of the app.');
  const bad = b.encounters.some(e => !e?.id || !e.game || typeof e.data !== 'object' || !Array.isArray(e.tags))
    || b.words.some(w => !w?.id || typeof w.term !== 'string' || !Array.isArray(w.tags));
  if (bad) throw new Error('The backup contains damaged records, so nothing was restored.');
  const result = { added: 0, copied: 0, unchanged: 0 };
  await d.transaction('rw', d.encounters, d.words, d.docs, async () => {
    for (const [table, rows] of [[d.encounters, b.encounters!], [d.words, b.words!], [d.docs, Array.isArray(b.docs) ? b.docs : []]] as const) {
      for (const row of rows as any[]) {
        const local = await (table as any).get(row.id);
        if (!local) { await (table as any).add(row); result.added++; }
        else if (same(local, row)) result.unchanged++;
        else {
          const id = row.id + '~restored';
          const prior = await (table as any).get(id);
          if (prior && same(prior, { ...row, id })) result.unchanged++;
          else { await (table as any).add({ ...row, id: prior ? row.id + '~' + uid() : id }); result.copied++; }
        }
      }
    }
  });
  return result;
}
export function toMarkdown(list: Encounter[]) {
  const val = (v: any): string => typeof v === 'string' ? (v.startsWith('data:') ? '(image: included in the JSON backup)' : v)
    : JSON.stringify(v, (_k, x) => typeof x === 'string' && x.startsWith('data:') ? '(image)' : x);
  return list.map(e => [`# ${e.title}`, `*${e.game} · ${e.activity} · ${new Date(e.createdAt).toLocaleDateString()}*`,
    e.tags.length ? `Tags: ${e.tags.join(', ')}` : '',
    ...Object.entries(e.data).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `## ${k}\n\n${val(v)}`),
    e.reflection ? `## Reflection\n\n${e.reflection}` : ''].filter(Boolean).join('\n\n')).join('\n\n---\n\n');
}
export function download(name: string, text: string, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
