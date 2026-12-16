export function parseDelimited(text: string, sep: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && cell === '') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ''));
}
export const stripHtml = (s: string) => s.replace(/<br\s*\/?>|<\/(div|p|li)>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();

export interface Table { columns: string[]; rows: string[][]; tagCol: number; notes: string[] }
/** Reads Anki text exports (with their #header lines) and ordinary CSV/TSV. */
export function readExport(raw: string): Table {
  const lines = raw.replace(/^﻿/, '').split('\n'); const meta: Record<string, string> = {};
  while (lines[0]?.startsWith('#')) { const m = lines.shift()!.slice(1).trim().match(/^([^:]+):(.*)$/); if (m) meta[m[1].toLowerCase()] = m[2]; }
  const body = lines.join('\n');
  const named: Record<string, string> = { tab: '\t', comma: ',', semicolon: ';', pipe: '|', space: ' ' };
  const declared = meta.separator?.replace(/\r$/, '');
  const sep = declared ? named[declared.trim().toLowerCase()] ?? declared : body.split('\n')[0].includes('\t') ? '\t' : ',';
  const rows = parseDelimited(body, sep);
  const width = Math.max(0, ...rows.map(r => r.length));
  let header: string[] | undefined = meta.columns?.replace(/\r$/, '').split(sep);
  if (!header && rows[0]?.some(h => /^(front|term|word)$/i.test(h.trim()))) header = rows.shift();
  const columns = Array.from({ length: width }, (_, i) => header?.[i]?.trim() || `Field ${i + 1}`);
  let tagCol = meta['tags column'] ? Number(meta['tags column']) - 1 : columns.findIndex(c => /^tags?$/i.test(c));
  for (const k of ['deck column', 'notetype column', 'guid column']) { const i = Number(meta[k]) - 1; if (i >= 0 && i < width) columns[i] = k.replace(' column', ''); }
  if (tagCol >= 0) columns[tagCol] = 'Tags';
  const notes = ['Text exports carry no review history, scheduling or card templates.'];
  if (/<img|\[sound:/i.test(body)) notes.push('Images and audio are referenced but their files are not in a text export. The references are kept in the raw field.');
  if (/<[a-z]/i.test(body)) notes.push('HTML formatting is removed from the displayed term and definition; the original fields are kept.');
  return { columns, rows, tagCol, notes };
}
const norm = (s: string) => stripHtml(s).toLowerCase().replace(/\s+/g, ' ').replace(/[\s.;:,]+$/, '');

/**
 * Anki "Basic (and reversed card)" exports write every note twice: Word→Meaning, then Meaning→Word.
 * Returns the indexes of rows that are the reversed half, so only Front-as-word rows remain.
 * A row is reversed when another row has its Back as that row's Front and the two definitions agree
 * (one may be a truncated copy of the other), and its Front is the longer of the two.
 */
export function findReversed(rows: string[][], termCol: number, defCol: number): Set<number> {
  const out = new Set<number>(); if (defCol < 0) return out;
  const f = rows.map(r => norm(r[termCol] ?? '')), bk = rows.map(r => norm(r[defCol] ?? ''));
  const byFront = new Map<string, number[]>(); f.forEach((k, i) => { if (k) (byFront.get(k) ?? byFront.set(k, []).get(k)!).push(i); });
  const agree = (x: string, y: string) => x.length > 0 && y.length > 0 && (x.startsWith(y) || y.startsWith(x));
  rows.forEach((_, i) => {
    if (!f[i] || !bk[i]) return;
    for (const j of byFront.get(bk[i]) ?? []) {
      if (j !== i && agree(bk[j], f[i]) && (f[i].length > bk[i].length || (f[i].length === bk[i].length && i > j))) { out.add(i); return; }
    }
  });
  // Stragglers whose mirror row is missing, judged only when the file clearly has reversed cards.
  if (out.size >= rows.length * 0.2) rows.forEach((_, i) => {
    if (!out.has(i) && f[i].split(' ').length >= 6 && bk[i] && bk[i].split(' ').length <= 3 && !byFront.has(f[i])) out.add(i);
  });
  return out;
}
export interface ImportResult { words: ReturnType<typeof toWords>; skippedReversed: number; skippedEmpty: number; skippedDuplicate: number }
/** Front is the word. The Back is kept as its definition and never becomes an entry of its own. */
export function toWords(t: Table, termCol: number, defCol: number) {
  return t.rows.map(r => ({
    term: stripHtml(r[termCol] ?? ''), definition: defCol >= 0 ? stripHtml(r[defCol] ?? '') : '',
    fields: Object.fromEntries(t.columns.map((c, i) => [c, r[i] ?? '']).filter((_, i) => i !== t.tagCol)),
    tags: t.tagCol >= 0 ? (r[t.tagCol] ?? '').split(/\s+/).filter(Boolean) : [],
  }));
}
export function importWords(t: Table, termCol: number, defCol: number, skipReversed = true): ImportResult {
  const skip = skipReversed ? findReversed(t.rows, termCol, defCol) : new Set<number>();
  const all = toWords(t, termCol, defCol); const seen = new Set<string>(); const words: typeof all = [];
  let skippedEmpty = 0, skippedDuplicate = 0;
  all.forEach((w, i) => {
    if (skip.has(i)) return;
    if (!w.term) { skippedEmpty++; return; }
    const k = w.term.toLowerCase() + '\u0000' + w.definition.toLowerCase();
    if (seen.has(k)) { skippedDuplicate++; return; } seen.add(k); words.push(w);
  });
  return { words, skippedReversed: skip.size, skippedEmpty, skippedDuplicate };
}
/** Entries saved by the earlier importer that are really the reversed half: their term is another entry's meaning. */
export function findLegacyReversed<T extends { id: string; term: string; definition: string; source: string }>(words: T[]): T[] {
  const rows = words.map(w => [w.term, w.definition]); const idx = findReversed(rows, 0, 1);
  return words.filter((w, i) => idx.has(i) && w.source === 'import');
}

export const starter: [string, string][] = [
  ['palimpsest', 'a page written over, where earlier writing still shows'], ['ineluctable', 'impossible to escape or avoid'], ['ephemeral', 'lasting a very short time'],
  ['liminal', 'at a threshold between two states'], ['equanimity', 'evenness of mind under strain'], ['numinous', 'inspiring a sense of the sacred or mysterious'],
  ['sonder', 'a recent coinage: the realisation that strangers have lives as vivid as yours'], ['obdurate', 'stubbornly unmoved'], ['lacuna', 'a gap or missing part'],
  ['quotidian', 'daily, ordinary'], ['sanguine', 'hopeful, confident'], ['recondite', 'little known, abstruse'],
];
import { guide, library, themes, forms, constraints, levels, type Level } from './devices';

/** Prefers whatever has been practised least, with ties broken at random. */
export function leastFirst<T>(items: T[], used: (t: T) => number, n: number, rnd = Math.random) {
  return items.map(t => ({ t, k: used(t), r: rnd() })).sort((a, b) => a.k - b.k || a.r - b.r).slice(0, n).map(x => x.t);
}
export interface Choice { level?: Level; focus?: string; wordUse?: Record<string, number>; deviceUse?: Record<string, number> }
/**
 * Picks devices from the whole library, least practised first, and prefers a new category for each pick,
 * so a challenge never leans on one family of figures and familiar devices do not crowd out the rest.
 */
export function pickDevices(n: number, opt: { focus?: string; tierMax?: number; use?: Record<string, number> } = {}, rnd = Math.random): string[] {
  const chosen: string[] = opt.focus && guide[opt.focus] ? [opt.focus] : [];
  const pool = library.filter(d => d.tier <= (opt.tierMax ?? 3) && !chosen.includes(d.name));
  while (chosen.length < n && pool.length) {
    const taken = new Set(chosen.map(c => guide[c]?.group));
    const fresh = pool.filter(d => !taken.has(d.group)); const from = fresh.length ? fresh : pool;
    const best = Math.min(...from.map(d => opt.use?.[d.name] ?? 0));
    const tied = from.filter(d => (opt.use?.[d.name] ?? 0) === best);
    const d = tied[Math.floor(rnd() * tied.length)]; chosen.push(d.name); pool.splice(pool.indexOf(d), 1);
  }
  return chosen;
}
export function makeChallenge(words: { term: string; definition: string }[], opt: Choice = {}, rnd = Math.random) {
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const l = levels[opt.level ?? 'Stretching'];
  // Entries that are really the meaning half of a reversed card are never offered as words to use.
  const rev = findReversed(words.map(w => [w.term, w.definition]), 0, 1); const clean = words.filter((_, i) => !rev.has(i));
  const chosen = leastFirst(clean.length >= l.words ? clean : words, w => opt.wordUse?.[w.term] ?? 0, l.words, rnd);
  const devices = pickDevices(l.devices, { focus: opt.focus, tierMax: l.tier, use: opt.deviceUse }, rnd);
  return { words: chosen.map(w => ({ term: w.term, definition: w.definition })), devices, theme: pick(themes), form: pick(forms), constraint: l.constraint ? pick(constraints) : '' };
}
/** How often each word and device has appeared in submitted poems. */
export function practice(list: { data: Record<string, any> }[]) {
  const wordUse: Record<string, number> = {}, deviceUse: Record<string, number> = {}, verdicts: Record<string, string> = {};
  for (const { data } of [...list].reverse()) {
    const sub = data.submissions?.at(-1); if (!sub) continue;
    for (const w of data.challenge.words) if (usesWord(sub.text, w.term)) wordUse[w.term] = (wordUse[w.term] ?? 0) + 1;
    for (const d of data.challenge.devices) { deviceUse[d] = (deviceUse[d] ?? 0) + 1; if (data['verdict_' + d]) verdicts[d] = data['verdict_' + d]; }
  }
  return { wordUse, deviceUse, verdicts };
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const usesWord = (text: string, term: string) => new RegExp(`(^|[^\\p{L}])${esc(term.toLowerCase())}(s|es|d|ed|ly)?(?![\\p{L}])`, 'u').test(text.toLowerCase());

/** Mechanical observations only. They count surface features and make no judgement of quality. */
export function observe(text: string, words: { term: string }[]) {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const out: string[] = [];
  const missing = words.filter(w => !usesWord(text, w.term)).map(w => w.term);
  out.push(missing.length ? `Not yet found: ${missing.join(', ')}.` : 'All the set words appear.');
  const verse = text.split('\n').map(s => s.trim()).filter(Boolean);
  if (verse.length) out.push(`${verse.length} line(s); words per line: ${verse.map(l => l.split(/\s+/).length).join(', ')}.`);
  const clauses = text.split(/[.!?;,\n]+/).map(c => c.toLowerCase().match(/[\p{L}']+/gu) ?? []).filter(c => c.length > 1);
  const repeats = (key: (c: string[]) => string) => [...new Set(clauses.slice(1).map((c, i) => key(c) === key(clauses[i]) ? key(c) : '').filter(Boolean))];
  const a = repeats(c => c[0]), e = repeats(c => c[c.length - 1]);
  if (a.length) out.push(`Successive clauses open alike (possible anaphora): “${a.join('”, “')}”.`);
  if (e.length) out.push(`Successive clauses close alike (possible epistrophe): “${e.join('”, “')}”.`);
  const toks = (l: string) => l.toLowerCase().match(/[\p{L}']+/gu) ?? [];
  const lines = verse.map(toks);
  const epiz = [...new Set(lines.flatMap(l => l.filter((w, i) => i && w === l[i - 1] && w.length > 2)))];
  if (epiz.length) out.push(`A word is repeated immediately (possible epizeuxis): “${epiz.join('”, “')}”.`);
  const ana = lines.flatMap((l, i) => i && l[0] && lines[i - 1].at(-1) === l[0] && l[0].length > 3 ? [l[0]] : []);
  if (ana.length) out.push(`A line begins with the word that ended the one before (possible anadiplosis): “${[...new Set(ana)].join('”, “')}”.`);
  const allit = verse.filter(l => { const c: Record<string, number> = {}; toks(l).filter(w => w.length > 2).forEach(w => c[w[0]] = (c[w[0]] ?? 0) + 1); return Math.max(0, ...Object.values(c)) >= 3; }).length;
  if (allit) out.push(`${allit} line(s) have three or more words starting with the same letter (possible alliteration).`);
  if (sentences.some(s => (s.match(/\b(and|or|nor)\b/gi)?.length ?? 0) >= 3)) out.push('A sentence uses three or more conjunctions (possible polysyndeton).');
  return out;
}
