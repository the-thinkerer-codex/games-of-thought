/** The curiosity engine: turns a Wikipedia summary into candidate questions worth modelling.
 *  The language model proposes; this file validates, scores against a transparent checklist, and diversifies.
 *  Nothing here claims that a high score means a question is interesting, only that it is ready to be modelled. */
export const MODEL_TYPES = ['growth or decay', 'random process', 'network or graph', 'queue or flow', 'feedback or oscillation', 'scaling law', 'optimisation', 'geometry or optics', 'statistics or sampling', 'other'] as const;
export interface Quantity { name: string; unit: string; role: string }
export interface Candidate { question: string; strange: string; fromArticle: string; quantities: Quantity[]; modelType: string; estimate: string; homeCheck: string; uncertainty: string }
export interface Scored extends Candidate { score: number; checks: { label: string; ok: boolean }[] }

export const SYSTEM_PROMPT = 'You help a curious adult find questions about everyday life that can be modelled with mathematics. Be accurate and honest. Use only facts present in the supplied article text or very well-established general knowledge, and mark the latter as general knowledge. Never invent numbers, quotations, studies or sources. If an estimate is uncertain, say so. Reply with a single JSON object and nothing else.';

export function buildPrompt(title: string, extract: string, n = 4) {
  return `Article: ${title}\nExtract (from Wikipedia, CC BY-SA 4.0):\n"""${extract.slice(0, 1800)}"""\n\nPropose ${n} different questions, each about something in ordinary life that this article's idea could illuminate, in the spirit of a collection of surprising everyday-physics questions: concrete, a little strange, answerable by modelling. Avoid questions that only ask for facts.\n\nReturn JSON: {"candidates":[{"question": string ending with "?", "strange": one sentence on why it is surprising, "fromArticle": which part of the extract inspired it, or "general knowledge", "quantities":[{"name": string, "unit": string, "role": "input" | "output" | "parameter"}], "modelType": one of ${MODEL_TYPES.map(t => `"${t}"`).join(', ')}, "estimate": a rough back-of-envelope reasoning with orders of magnitude, "homeCheck": a safe observation or experiment using household things, "uncertainty": what you are unsure of}]}`;
}

const str = (v: unknown, max = 600) => typeof v === 'string' ? v.trim().slice(0, max) : '';
/** Tolerates code fences and extra prose; drops malformed candidates instead of failing the whole batch. */
export function parseCandidates(text: string): Candidate[] {
  let raw = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = raw.indexOf('{'), b = raw.lastIndexOf('}'); if (a < 0 || b < a) return []; raw = raw.slice(a, b + 1);
  let j: any; try { j = JSON.parse(raw); } catch { return []; }
  const list: unknown[] = Array.isArray(j) ? j : Array.isArray(j?.candidates) ? j.candidates : [];
  const out: Candidate[] = [];
  for (const c of list as any[]) {
    const question = str(c?.question, 300); if (question.length < 12) continue;
    const quantities: Quantity[] = (Array.isArray(c?.quantities) ? c.quantities : []).map((q: any) => ({ name: str(q?.name, 60), unit: str(q?.unit, 30), role: ['input', 'output', 'parameter'].includes(q?.role) ? q.role : 'parameter' })).filter((q: Quantity) => q.name).slice(0, 8);
    const modelType = (MODEL_TYPES as readonly string[]).includes(c?.modelType) ? c.modelType : 'other';
    out.push({ question, strange: str(c?.strange), fromArticle: str(c?.fromArticle, 300), quantities, modelType, estimate: str(c?.estimate, 900), homeCheck: str(c?.homeCheck, 500), uncertainty: str(c?.uncertainty, 400) });
  }
  return out;
}
/** A checklist of readiness to model, out of 6. It is not a measure of how interesting a question is. */
export function score(c: Candidate): Scored {
  const checks = [
    { label: 'Phrased as a question', ok: c.question.endsWith('?') },
    { label: 'Two or more quantities with units', ok: c.quantities.filter(q => q.unit && q.unit !== '-' ).length >= 2 },
    { label: 'Has both an input and an output', ok: c.quantities.some(q => q.role === 'input') && c.quantities.some(q => q.role === 'output') },
    { label: 'Offers a rough estimate', ok: c.estimate.length >= 40 },
    { label: 'Can be checked at home', ok: c.homeCheck.length >= 20 },
    { label: 'Admits what is uncertain', ok: c.uncertainty.length >= 10 },
  ];
  return { ...c, checks, score: checks.filter(x => x.ok).length };
}
/** Highest score first, preferring a new model type each time so the list is not all one flavour. */
export function rank(list: Candidate[]): Scored[] {
  const pool = list.map(score).sort((a, b) => b.score - a.score); const out: Scored[] = []; const used = new Set<string>();
  while (pool.length) { const i = Math.max(0, pool.findIndex(c => !used.has(c.modelType))); const [c] = pool.splice(i, 1); used.add(c.modelType); out.push(c); }
  return out;
}
/** Notebook fields from a chosen candidate. Everything from the model is labelled so it is never mistaken for the person's own thinking. */
export function toSeed(c: Candidate, article: { title: string; url: string }) {
  return {
    title: c.question.length > 70 ? c.question.slice(0, 67) + '…' : c.question, question: c.question,
    variables: c.quantities.map(q => `${q.name} (${q.unit || 'units?'}), ${q.role}`).join('\n'),
    curiosity: { title: article.title, url: article.url, licence: 'CC BY-SA 4.0 (Wikipedia)' },
    seedNotes: { label: 'Suggested by the curiosity engine (AI-generated, unverified)', strange: c.strange, fromArticle: c.fromArticle, modelType: c.modelType, estimate: c.estimate, homeCheck: c.homeCheck, uncertainty: c.uncertainty },
  };
}
/** Short-lived hand-off between pages, so long text need not travel in a web address. */
export const stash = {
  put(v: unknown) { const id = Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('got-stash-' + id, JSON.stringify(v)); } catch { /* storage may be unavailable */ } return id; },
  take<T>(id: string | null): T | null { if (!id) return null; try { const r = sessionStorage.getItem('got-stash-' + id); return r ? JSON.parse(r) as T : null; } catch { return null; } },
};
