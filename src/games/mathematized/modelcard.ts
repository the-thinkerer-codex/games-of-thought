// The formal model card: a structured description of a model, and a plain Euler-method Python skeleton made from it.
export interface Card { states: string; params: string; equations: string; step: string; steps: string; outputs: string; validation: string }
export const cardFields: { k: keyof Card; label: string; hint: string; rows: number }[] = [
  { k: 'states', label: 'State variables', hint: 'One per line: name | unit | starting value. Example: T | °C | 90', rows: 3 },
  { k: 'params', label: 'Parameters', hint: 'One per line: name | unit | value | where the number comes from. Example: k | 1/min | 0.07 | fitted to my tea', rows: 3 },
  { k: 'equations', label: 'Equations', hint: 'One per line, as rates of change, in Python notation. Example: dT/dt = -k*(T - Troom). Put any constants in the parameters.', rows: 3 },
  { k: 'step', label: 'Method', hint: 'Euler is the simplest method: new = old + rate × dt. Say why your step is small enough.', rows: 2 },
  { k: 'steps', label: 'Time step and number of steps', hint: 'Two numbers, dt then steps. Example: 0.5 | 120', rows: 1 },
  { k: 'outputs', label: 'Outputs', hint: 'What will you read off or plot, and why does it answer the question?', rows: 2 },
  { k: 'validation', label: 'Validation plan', hint: 'What measurement or known case would show the model is wrong? What would you change first?', rows: 2 },
];
export const emptyCard = (): Card => ({ states: '', params: '', equations: '', step: '', steps: '', outputs: '', validation: '' });
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
const EXPR = /^[A-Za-z0-9_+\-*/().,\s]+$/;
const FUNCS = ['sqrt', 'exp', 'log', 'sin', 'cos', 'pi'];
const lines = (s: string) => s.split('\n').map(l => l.trim()).filter(Boolean);
const num = (s: string) => { const v = Number(s); return s.trim() !== '' && Number.isFinite(v) ? v : NaN; };
/** Builds runnable Python from a card, or says what is missing. Nothing is guessed. */
export function pythonSkeleton(c: Card): { code?: string; problems: string[] } {
  const problems: string[] = [];
  const st = lines(c.states).map(l => l.split('|').map(x => x.trim()));
  const pa = lines(c.params).map(l => l.split('|').map(x => x.trim()));
  const eq = lines(c.equations).map(l => /^d([A-Za-z_]\w*)\/dt\s*=\s*(.+)$/.exec(l));
  const [dtS, nS] = c.steps.split('|').map(x => x.trim()); const dt = num(dtS ?? ''), n = num(nS ?? '');
  if (!st.length) problems.push('Add at least one state variable (name | unit | starting value).');
  if (!eq.length) problems.push('Add at least one equation like dx/dt = …');
  if (!(dt > 0) || !(n >= 1) || n > 5000) problems.push('Give the time step and number of steps as “dt | steps”, with dt above 0 and 1 to 5000 steps.');
  const names = new Set<string>(), sv: [string, number][] = [];
  st.forEach(r => { if (!IDENT.test(r[0] ?? '') || !Number.isFinite(num(r[2] ?? ''))) problems.push(`State “${r.join(' | ')}” needs a name and a numeric starting value.`); else { names.add(r[0]); sv.push([r[0], num(r[2])]); } });
  const pv: [string, number][] = [];
  pa.forEach(r => { if (!IDENT.test(r[0] ?? '') || !Number.isFinite(num(r[2] ?? ''))) problems.push(`Parameter “${r.join(' | ')}” needs a name and a numeric value.`); else { if (names.has(r[0])) problems.push(`“${r[0]}” is used twice.`); names.add(r[0]); pv.push([r[0], num(r[2])]); } });
  const rates: [string, string][] = [];
  eq.forEach((m, i) => {
    const raw = lines(c.equations)[i];
    if (!m) { problems.push(`Equation “${raw}” should look like dx/dt = expression.`); return; }
    if (!EXPR.test(m[2])) problems.push(`Equation “${raw}” uses a character that is not allowed. Use numbers, names, + - * / ** ( ).`);
    else { const used = m[2].match(/[A-Za-z_]\w*/g) ?? []; const bad = used.filter(u => !names.has(u) && !FUNCS.includes(u)); if (bad.length) problems.push(`Equation “${raw}” uses ${[...new Set(bad)].join(', ')}, which you have not defined as a state or parameter.`); }
    if (!sv.some(s => s[0] === m[1])) problems.push(`Equation “${raw}” is for “${m[1]}”, which is not a state variable.`);
    rates.push([m[1], m[2]]);
  });
  sv.forEach(([s]) => { if (!rates.some(r => r[0] === s)) problems.push(`State “${s}” has no equation. If it never changes, make it a parameter.`); });
  if (problems.length) return { problems };
  const code = `# Made from your model card. Read it line by line: it is yours to change.
from math import sqrt, exp, log, sin, cos, pi

# Parameters
${pv.map(([k, v]) => `${k} = ${v}`).join('\n') || '# (none)'}

dt = ${dt}      # time step
steps = ${n}

def simulate():
    # State variables, with their starting values
${sv.map(([k, v]) => `    ${k} = ${v}`).join('\n')}
    t = 0.0
    xs = [t]
${sv.map(([k]) => `    ${k}_hist = [${k}]`).join('\n')}
    for _ in range(steps):
        # Rates of change, all worked out from the OLD state
${rates.map(([k, e]) => `        d${k} = ${e}`).join('\n')}
        # Euler step: new = old + rate * dt
${sv.map(([k]) => `        ${k} = ${k} + d${k} * dt`).join('\n')}
        t = t + dt
        xs.append(t)
${sv.map(([k]) => `        ${k}_hist.append(${k})`).join('\n')}
    return {"x": xs, "series": {${sv.slice(0, 3).map(([k]) => `"${k}": ${k}_hist`).join(', ')}}, "xlabel": "time", "ylabel": "${sv.slice(0, 3).map(([k]) => k).join(', ')}"}

result = simulate()
print("Final values:", {k: round(v[-1], 4) for k, v in result["series"].items()})
`;
  return { code, problems };
}
