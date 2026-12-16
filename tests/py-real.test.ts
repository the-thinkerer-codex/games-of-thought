import { loadPyodide } from 'pyodide';
import { test, expect } from 'vitest';
import { lessons } from '../src/games/mathematized/lessons';
import { pythonSkeleton } from '../src/games/mathematized/modelcard';
import { trafficPath, checkProgram, parseChecks } from '../src/games/mathematized/paths';
import { toOut } from '../src/games/mathematized/pyclient';
test('lessons run in real Python', async () => {
  const py = await loadPyodide();
  for (const l of lessons) {
    let out = ''; py.setStdout({ batched: s => { out += s + '\n'; } });
    const g = py.globals.get('dict')();
    await py.runPythonAsync(l.code, { globals: g });
    if (l.expect) expect(out).toContain(l.expect);
    const f = g.get('simulate'); if (f) { const r = f().toJs({ dict_converter: Object.fromEntries }); const o = toOut(r); expect(o.error, l.id).toBeUndefined(); expect(o.out!.series[0].xs.length).toBeGreaterThan(3); }
  }
  const r = pythonSkeleton({ states: 'T | C | 90', params: 'k | 1/min | 0.07 | fit\nTroom | C | 20 | room', equations: 'dT/dt = -k*(T - Troom)', step: '', steps: '1 | 60', outputs: '', validation: '' });
  expect(r.problems).toEqual([]);
  let out = ''; py.setStdout({ batched: s => { out += s + '\n'; } });
  await py.runPythonAsync(r.code!); expect(out).toMatch(/Final values: \{'T': 2[0-9]\./);
}, 120000);
test('traffic code exercise: solution passes, wrong answers fail', async () => {
  const py = await loadPyodide(); const c = trafficPath.screens.find(s => s.t === 'code') as any;
  const grade = async (code: string) => { let out = ''; py.setStdout({ batched: s => { out += s + '\n'; } }); await py.runPythonAsync(code + checkProgram(c.checks), { globals: py.globals.get('dict')() }); return parseChecks(out, c.checks.length); };
  expect(await grade(c.solution)).toEqual([true, true, true, true, true]);
  const wrong = await grade(c.solution.replace('v + 1', 'v + 2').replace('vmax + 1', 'vmax')); expect(wrong!.some(x => !x)).toBe(true);
}, 60000);
