// Builds a character's motivational profile from the readings a person has locked, across a whole book.
import { byId, groups, ingredients, type Group } from './ingredients';
export interface Reading { who?: string; picks?: Record<string, number>; locked?: boolean }
export interface EncLike { data: { bookId?: string; ch?: number; chTitle?: string; readings?: Record<string, Reading> } }
export interface CharProfile { name: string; passages: number; weights: Record<string, number>; byGroup: Record<Group, number>; byChapter: { ch: number; title: string; top: string[] }[]; unused: string[] }
const key = (n: string) => n.trim().toLowerCase().replace(/\s+/g, ' ');
export function aggregate(encs: EncLike[], bookId: string): CharProfile[] {
  type Acc = { name: string; passages: number; weights: Record<string, number>; ch: Map<number, { title: string; w: Record<string, number> }> };
  const m = new Map<string, Acc>();
  for (const e of encs) {
    if (e.data.bookId !== bookId) continue;
    for (const r of Object.values(e.data.readings ?? {})) {
      if (!r.locked || !r.who?.trim() || !r.picks) continue;
      const k = key(r.who); const c: Acc = m.get(k) ?? { name: r.who.trim(), passages: 0, weights: {}, ch: new Map() }; m.set(k, c); c.passages++;
      const ch = e.data.ch ?? 0, cc = c.ch.get(ch) ?? { title: e.data.chTitle ?? `Section ${ch + 1}`, w: {} as Record<string, number> }; c.ch.set(ch, cc);
      for (const [id, n] of Object.entries(r.picks)) { if (!byId(id)) continue; c.weights[id] = (c.weights[id] ?? 0) + n; cc.w[id] = (cc.w[id] ?? 0) + n; }
    }
  }
  return [...m.values()].map(c => {
    const byGroup = Object.fromEntries(groups.map(g => [g.id, 0])) as Record<Group, number>;
    for (const [id, n] of Object.entries(c.weights)) byGroup[byId(id)!.group] += n;
    const byChapter = [...c.ch.entries()].sort((a, b) => a[0] - b[0]).map(([ch, v]) => ({ ch, title: v.title, top: Object.entries(v.w).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 2).map(x => x[0]) }));
    return { name: c.name, passages: c.passages, weights: c.weights, byGroup, byChapter, unused: ingredients.filter(i => !c.weights[i.id]).map(i => i.id) };
  }).sort((a, b) => b.passages - a.passages || a.name.localeCompare(b.name));
}
export const topN = (p: CharProfile, n = 3) => Object.entries(p.weights).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
