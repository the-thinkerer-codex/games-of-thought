// Turning a Project Gutenberg text into chapters, passages and sentences. Runs on this device; nothing is sent anywhere.
export interface Parsed { title: string; author: string; body: string; sections: { title: string; start: number }[] }
const START = /\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\*{3}/i, END = /\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\*{3}/i;
const norm = (t: string) => t.replace(/\r\n?/g, '\n').replace(/^﻿/, '');
export function htmlToText(html: string): string {
  const d = new DOMParser().parseFromString(html, 'text/html'); d.querySelectorAll('script,style').forEach(n => n.remove());
  d.querySelectorAll('p,div,br,h1,h2,h3,h4,h5,h6,li,blockquote').forEach(n => n.after('\n\n'));
  return (d.body.textContent ?? '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
}
const CHAPTER = /^\s*(?:(?:CHAPTER|Chapter|BOOK|Book|PART|Part|STAVE|Stave|LETTER|Letter|ACT|Act|SECTION|Section)\b.{0,70}|(?:[IVXLC]{1,7}\.?)|(?:\d{1,3}\.?))\s*$/;
export function parseGutenberg(raw: string): Parsed {
  const t = norm(raw); const head = t.slice(0, 6000);
  const grab = (k: string) => (new RegExp('^' + k + ':\\s*(.+)$', 'mi').exec(head)?.[1] ?? '').trim();
  const s = START.exec(t), e = END.exec(t);
  let body = t.slice(s ? s.index + s[0].length : 0, e ? e.index : t.length).replace(/^\s+|\s+$/g, '');
  body = body.replace(/^\[Illustration[^\]]*\]\s*$/gm, '');
  const sections: { title: string; start: number }[] = []; let pos = 0;
  const lines = body.split('\n'); const starts: number[] = [];
  for (let i = 0; i < lines.length; i++) { const L = lines[i]; if (CHAPTER.test(L) && L.trim() && (i === 0 || !lines[i - 1].trim()) && (i + 1 >= lines.length || !lines[i + 1].trim())) starts.push(pos); pos += L.length + 1; }
  // The table of contents repeats chapter lines close together; keep only headings followed by real text.
  const heads = starts.filter((p, k) => (starts[k + 1] ?? body.length) - p > 1500);
  heads.forEach(p => sections.push({ title: body.slice(p, body.indexOf('\n', p) < 0 ? undefined : body.indexOf('\n', p)).trim(), start: p }));
  if (sections.length < 2) { sections.length = 0; const size = 12000; for (let p = 0, n = 1; p < body.length; n++) { let end = Math.min(body.length, p + size); const br = body.indexOf('\n\n', end); end = br < 0 ? body.length : br; sections.push({ title: `Part ${n}`, start: p }); p = end + 2; } }
  else if (sections[0].start > 1500) sections.unshift({ title: 'Opening', start: 0 });
  return { title: grab('Title'), author: grab('Author'), body, sections };
}
export const sectionText = (body: string, sections: { start: number }[], i: number) => body.slice(sections[i].start, sections[i + 1]?.start ?? body.length);
/** Passages of roughly 400–900 characters, never splitting a paragraph unless one is huge. */
export function passages(text: string, target = 700): string[] {
  const paras = text.split(/\n{2,}/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  if (paras[0] && paras[0].length < 90) paras.shift(); // the chapter heading
  const out: string[] = []; let cur = '';
  for (const p of paras) { if (cur && cur.length + p.length > target * 1.3) { out.push(cur); cur = ''; } cur = cur ? cur + '\n\n' + p : p; if (cur.length >= target) { out.push(cur); cur = ''; } }
  if (cur) out.push(cur);
  return out.filter(p => p.replace(/\s/g, '').length > 60);
}
const ABBR = /\b(?:Mr|Mrs|Ms|Dr|St|Mme|Messrs|Col|Capt|Lt|Gen|Prof|Rev|Hon|No|vs|etc)\.$/;
export function sentences(para: string): string[] {
  const raw = para.match(/[^.!?…]+(?:[.!?…]+["”’')\]]*|$)\s*/g)?.map(s => s.trim()).filter(Boolean) ?? [para];
  const out: string[] = [];
  for (const s of raw) { if (out.length && ABBR.test(out[out.length - 1])) out[out.length - 1] += ' ' + s; else out.push(s); }
  return out;
}
