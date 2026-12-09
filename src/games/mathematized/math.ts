export function logistic(r: number, x0: number, n = 60) { const xs = [x0]; for (let i = 0; i < n; i++) xs.push(r * xs[i] * (1 - xs[i])); return xs; }
export function rng(seed: number) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const birthday = (n: number, days = 365) => { let p = 1; for (let i = 0; i < n; i++) p *= Math.max(0, days - i) / days; return 1 - p; };
/** Single-server queue (M/M/1): waits via Lindley's recursion. */
export function queue(lambda: number, mu: number, n: number, seed: number) {
  const r = rng(seed), exp = (k: number) => -Math.log(1 - r()) / k; const waits = [0]; let service = exp(mu);
  for (let i = 1; i < n; i++) { waits.push(Math.max(0, waits[i - 1] + service - exp(lambda))); service = exp(mu); }
  return { waits, mean: waits.reduce((a, b) => a + b, 0) / n, theory: lambda < mu ? lambda / (mu * (mu - lambda)) : Infinity };
}
export type Graph = number[][];
export function scaleFree(n: number, m: number, seed: number): Graph {
  const r = rng(seed), g: Graph = Array.from({ length: n }, () => []), ends: number[] = [];
  const link = (a: number, b: number) => { g[a].push(b); g[b].push(a); ends.push(a, b); };
  for (let i = 0; i <= m; i++) for (let j = 0; j < i; j++) link(i, j);
  for (let v = m + 1; v < n; v++) { const t = new Set<number>(); while (t.size < m) t.add(ends[Math.floor(r() * ends.length)]); t.forEach(u => link(v, u)); }
  return g;
}
export function removalOrder(g: Graph, targeted: boolean, seed: number) {
  const r = rng(seed), ids = g.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return targeted ? ids.sort((a, b) => g[b].length - g[a].length) : ids;
}
export function largestComponent(g: Graph, removed: Set<number>) {
  const seen = new Set(removed); let best = 0;
  for (let s = 0; s < g.length; s++) { if (seen.has(s)) continue; let size = 0; const stack = [s]; seen.add(s);
    while (stack.length) { const v = stack.pop()!; size++; for (const u of g[v]) if (!seen.has(u)) { seen.add(u); stack.push(u); } }
    best = Math.max(best, size); }
  return best;
}
/** Discrete-time SIR with well-mixed contacts. */
export function sir(beta: number, gamma: number, steps = 120, i0 = 0.01) {
  let s = 1 - i0, i = i0, rec = 0; const out = [{ s, i, r: rec }];
  for (let t = 0; t < steps; t++) { const inf = Math.min(s, beta * s * i), heal = gamma * i; s -= inf; i += inf - heal; rec += heal; out.push({ s, i, r: rec }); }
  return out;
}
