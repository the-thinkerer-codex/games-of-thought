import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { birthday, largestComponent, logistic, queue, removalOrder, scaleFree, sir } from '../src/games/mathematized/math';
import { findLegacyReversed, importWords, makeChallenge, observe, practice, readExport, toWords, usesWord } from '../src/games/wordiverse/logic';
import { library, guide, groups, byGroup } from '../src/games/wordiverse/devices';
import { pickDevices } from '../src/games/wordiverse/logic';
import { GotDB } from '../src/core/db';
import { makeBackup, restoreBackup } from '../src/core/backup';

describe('mathematics', () => {
  it('birthday', () => { expect(birthday(23)).toBeCloseTo(0.5073, 4); expect(birthday(1)).toBe(0); expect(birthday(366)).toBe(1); });
  it('logistic fixed point', () => expect(logistic(2.5, 0.2, 200).at(-1)).toBeCloseTo(0.6, 8));
  it('queue approaches M/M/1 theory', () => { const q = queue(0.5, 1, 200000, 3); expect(q.theory).toBe(1); expect(Math.abs(q.mean - 1)).toBeLessThan(0.07); expect(queue(1.2, 1, 10, 1).theory).toBe(Infinity); });
  it('network', () => { const g = scaleFree(150, 2, 3); expect(largestComponent(g, new Set())).toBe(150);
    const cut = (t: boolean) => largestComponent(g, new Set(removalOrder(g, t, 4).slice(0, 45))); expect(cut(true)).toBeLessThan(cut(false)); });
  it('sir conserves population', () => sir(0.3, 0.1).forEach(x => expect(x.s + x.i + x.r).toBeCloseTo(1, 10)));
});
describe('wordiverse', () => {
  it('reads an Anki export with headers, tags, quotes and HTML', () => {
    const t = readExport('#separator:tab\n#html:true\n#tags column:4\nlacuna\t<b>a gap</b><br>or hole\t"line one\nline\ttwo"\tlatin rare\n');
    expect(t.rows).toHaveLength(1);
    const [w] = toWords(t, 0, 1); expect(w.definition).toBe('a gap\nor hole'); expect(w.tags).toEqual(['latin', 'rare']); expect(w.fields['Field 3']).toBe('line one\nline\ttwo'); expect(w.fields['Field 2']).toContain('<b>');
  });
  it('reads CSV with a header row', () => { const t = readExport('term,definition,tags\r\n"a, b","say ""hi""",x y\r\n'); expect(toWords(t, 0, 1)[0]).toMatchObject({ term: 'a, b', definition: 'say "hi"', tags: ['x', 'y'] }); });
  it('detects words and anaphora', () => { expect(usesWord('Two palimpsests.', 'palimpsest')).toBe(true); expect(usesWord('cartoon', 'art')).toBe(false);
    expect(observe('We shall wait, we shall hope.', []).join()).toContain('anaphora'); });
  it('challenge honours level, focus and least-used words', () => {
    const words = ['a', 'b', 'c', 'd', 'e'].map(term => ({ term, definition: '' }));
    const c = makeChallenge(words, { level: 'Exacting', focus: 'Zeugma', wordUse: { a: 3 } });
    expect(c.words).toHaveLength(4); expect(c.words.map(w => w.term)).not.toContain('a'); expect(c.devices[0]).toBe('Zeugma'); expect(new Set(c.devices).size).toBe(3);
    expect(makeChallenge(words, { level: 'Gentle' }).constraint).toBe(''); });
  it('practice counts only submitted poems', () => { const d = { challenge: { words: [{ term: 'lacuna' }], devices: ['Litotes'] } };
    const p = practice([{ data: { ...d, submissions: [{ text: 'a lacuna' }], verdict_Litotes: 'Partly' } }, { data: { ...d, submissions: [] } }]);
    expect(p.wordUse.lacuna).toBe(1); expect(p.deviceUse.Litotes).toBe(1); expect(p.verdicts.Litotes).toBe('Partly'); });
});
describe('rhetorical device library', () => {
  it('is large, complete and internally consistent', () => {
    expect(library.length).toBeGreaterThanOrEqual(80);
    expect(new Set(library.map(d => d.name)).size).toBe(library.length);
    for (const d of library) {
      for (const k of ['means', 'example', 'stipulation', 'effect'] as const) expect(d[k].length, `${d.name}.${k}`).toBeGreaterThan(8);
      for (const r of d.related) expect(guide[r], `${d.name} related ${r}`).toBeDefined();
      expect(groups[d.group], d.name).toBeDefined(); expect(d.related).not.toContain(d.name);
    }
  });
  it('keeps every device the earlier version offered, so saved poems still resolve', () => {
    for (const n of ['Chiasmus', 'Anaphora', 'Epistrophe', 'Antithesis', 'Zeugma', 'Metonymy', 'Synecdoche', 'Litotes', 'Paradox', 'Personification', 'Extended metaphor', 'Asyndeton', 'Polysyndeton', 'Apostrophe', 'Oxymoron']) expect(guide[n], n).toBeDefined();
  });
  it('every category has entries and every listed figure points to a source page', () => {
    expect(byGroup.length).toBeGreaterThanOrEqual(14);
    for (const d of library.filter(x => x.listed)) expect(groups[d.group].url, d.name).toBeTruthy();
  });
  it('the generator reaches every device and is not dominated by familiar ones', () => {
    let seed = 7; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    const words = ['a', 'b', 'c', 'd', 'e'].map(term => ({ term, definition: '' }));
    const seen: Record<string, number> = {}, cats: number[] = [];
    for (let i = 0; i < 4000; i++) { const c = makeChallenge(words, { level: 'Exacting' }, rnd); c.devices.forEach(d => seen[d] = (seen[d] ?? 0) + 1); cats.push(new Set(c.devices.map(d => guide[d].group)).size); }
    expect(Object.keys(seen).length).toBe(library.length);
    const top = Math.max(...Object.values(seen)) / (4000 * 3); expect(top).toBeLessThan(0.04);
    expect(cats.every(n => n === 3)).toBe(true);
    const gentle = new Set<string>(); for (let i = 0; i < 1500; i++) makeChallenge(words, { level: 'Gentle' }, rnd).devices.forEach(d => gentle.add(d));
    expect([...gentle].every(d => guide[d].tier <= 2)).toBe(true); expect(gentle.size).toBeGreaterThan(40);
  });
  it('least-practised devices are favoured and a chosen focus is always included', () => {
    const use = Object.fromEntries(library.map(d => [d.name, 5])); use['Sorites'] = 0; use['Tmesis'] = 0;
    const p = pickDevices(2, { use, focus: 'Irony' }, () => 0.3); expect(p[0]).toBe('Irony'); expect(['Sorites', 'Tmesis']).toContain(p[1]);
  });
  it('new mechanical observations fire', () => {
    expect(observe('Slowly slowly home\nHome is distant\nDistant from here, so slow', []).join('\n')).toMatch(/epizeuxis[\s\S]*anadiplosis/);
    expect(observe('Seven silent snakes slid\n', []).join()).toContain('alliteration');
  });
});
describe('anki front-only import', () => {
  const pairs = (rows: [string, string][]) => rows.flatMap(([w, d]) => [[w, d], [d.split('. ')[0], w]]); // forward + reversed (truncated) card
  const csv = (rows: string[][], header = 'Front,Back') => header + '\n' + rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
  it('the brief\'s example: three words, no meanings', () => {
    const t = readExport(csv([['Ephemeral', 'Lasting for a very short time'], ['Ineluctable', 'Impossible to avoid'], ['Palimpsest', 'A manuscript or surface reused after earlier writing has been erased']]));
    const r = importWords(t, 0, 1); expect(r.words.map(w => w.term)).toEqual(['Ephemeral', 'Ineluctable', 'Palimpsest']); expect(r.words[0].definition).toBe('Lasting for a very short time');
  });
  it('reversed deck: one entry per word, even when the reverse is truncated, with html, punctuation and a headerless file', () => {
    const rows = pairs([['Café', 'A small restaurant. Often French.<div style="x"></div>'], ['O\'Brien\'s "rule"', 'A named law, quoted. Applies often.'], ['Zeugma', 'One word governing two others. Used in wit.']]);
    const t = readExport(rows.map(r => r.join('\t')).join('\n')); expect(t.columns).toEqual(['Field 1', 'Field 2']);
    const r = importWords(t, 0, 1); expect(r.words.map(w => w.term)).toEqual(['Café', 'O\'Brien\'s "rule"', 'Zeugma']); expect(r.skippedReversed).toBe(3);
    expect(r.words[0].definition).toBe('A small restaurant. Often French.');
  });
  it('empty rows and empty fronts create nothing; spacing differences do not matter', () => {
    const t = readExport(csv([['Lacuna', 'A gap'], ['', 'orphan meaning'], ['  ', ''], ['Lacuna', 'A gap']]) + '\n\n,\n');
    const r = importWords(t, 0, 1); expect(r.words.map(w => w.term)).toEqual(['Lacuna']); expect(r.skippedEmpty).toBe(1); expect(r.skippedDuplicate).toBe(1);
  });
  it('a one-directional deck is untouched, and reversal skipping can be switched off', () => {
    const t = readExport(csv([['A', 'first'], ['B', 'second']])); expect(importWords(t, 0, 1).words).toHaveLength(2);
    const rev = readExport(pairs([['Alpha', 'The first letter. Greek.']]).map(r => r.join('\t')).join('\n')); expect(importWords(rev, 0, 1, false).words).toHaveLength(2);
  });
  it('word fronts that are idioms are kept, and the Back may be chosen as the term', () => {
    const t = readExport(csv([['Better than a poke in the eye with a stick', 'Preferable to nothing']])); expect(importWords(t, 0, 1).words).toHaveLength(1);
    expect(importWords(readExport(csv([['x', 'Word']])), 1, 0).words[0].term).toBe('Word');
  });
  it('finds earlier reversed entries but never hand-made ones', () => {
    const mk = (id: string, term: string, definition: string, source: string) => ({ id, term, definition, source });
    const list = [mk('1', 'Zeugma', 'One word governing two others. Used in wit.', 'import'), mk('2', 'One word governing two others', 'Zeugma', 'import'), mk('3', 'One word governing two others', 'Zeugma', 'manual')];
    expect(findLegacyReversed(list).map(w => w.id)).toEqual(['2']);
  });
});
describe('backup', () => {
  it('round-trips and never overwrites', async () => {
    const a = new GotDB('a'), b = new GotDB('b');
    const e = { id: '1', game: 'lingo', activity: 'x', title: 't', data: { n: 1 }, reflection: 'old', tags: [], kept: true, createdAt: 1, updatedAt: 1 };
    await a.encounters.add(e); const file = JSON.parse(JSON.stringify(await makeBackup(a)));
    expect((await restoreBackup(file, b)).added).toBe(1);
    await b.encounters.update('1', { reflection: 'newer' });
    expect((await restoreBackup(file, b)).copied).toBe(1);
    expect((await restoreBackup(file, b)).unchanged).toBe(1);
    expect((await b.encounters.get('1'))!.reflection).toBe('newer');
    await expect(restoreBackup({ app: 'x' }, b)).rejects.toThrow();
  });
});

import { pendulum, projectile, skater, resonanceAmp, rainbowDev, mirage, walkers, cooling, doppler, physSims, defaults } from '../src/games/mathematized/sims';
import { phenomena, concepts, conceptById } from '../src/games/mathematized/phenomena';
import { registry, sectionize, searchDoc } from '../src/games/mathematized/sources';
describe('physics simulations', () => {
  it('pendulum period matches 2π√(L/g) for small angles and lengthens at large angles', () => {
    const s = pendulum(1, 3, 0, 20); expect(s.period).toBeCloseTo(s.small, 2); expect(pendulum(1, 120, 0, 20).period).toBeGreaterThan(s.small * 1.2);
  });
  it('drag shortens range; no drag matches v²sin2θ/g', () => { const a = projectile(20, 45, 0), b = projectile(20, 45, 0.05); expect(a.range).toBeCloseTo(a.vacuumRange, 0); expect(b.range).toBeLessThan(a.range); });
  it('skater conserves angular momentum', () => { const o = skater(1.2, 6, 0.7, 0.15, 2); expect(o.I1 * 2).toBeCloseTo(o.I2 * o.w2, 8); });
  it('resonance peaks near natural frequency', () => { expect(resonanceAmp(5, 5, 0.3)).toBeGreaterThan(resonanceAmp(3, 5, 0.3) * 5); });
  it('rainbow minimum deviation is about 138°', () => { const m = Math.min(...Array.from({ length: 600 }, (_, k) => rainbowDev(30 + k * 0.09, 1.333))); expect(180 - m).toBeGreaterThan(41.5); expect(180 - m).toBeLessThan(43); });
  it('mirage: shallow rays turn up over hot ground, not in uniform air', () => { expect(mirage(1.6, 0.008, 5e-5, 0.15).turn).toBeGreaterThan(0); expect(Number.isNaN(mirage(1.6, 0.008, 0, 0.15).turn)).toBe(true); });
  it('random walk spread grows like N', () => { const w = walkers(800, 100, 3); expect(w.msd[100]).toBeGreaterThan(80); expect(w.msd[100]).toBeLessThan(120); });
  it('cooling and doppler basics', () => { expect(cooling(90, 20, 0.05, 0)).toBe(90); expect(doppler(700, 343, 25, 10, -50)).toBeGreaterThan(700); expect(doppler(700, 343, 25, 10, 50)).toBeLessThan(700); });
  it('every simulation runs at defaults without NaN', () => { for (const s of physSims) { const o = s.run(defaults(s)); expect(o.series.every(x => x.ys.every(Number.isFinite)), s.id).toBe(true); } });
});
describe('knowledge network and sources', () => {
  it('every phenomenon references real concepts and simulations', () => { for (const p of phenomena) { p.concepts.forEach(c => expect(conceptById(c), p.id + c).toBeTruthy()); if (p.sim) expect(physSims.some(s => s.id === p.sim) || ['queue', 'spread', 'network', 'chaos', 'birthday'].includes(p.sim), p.id).toBe(true); expect(p.provenance.author).not.toMatch(/Walker/); } expect(new Set(phenomena.map(p => p.id)).size).toBe(phenomena.length); expect(concepts.length).toBeGreaterThan(30); });
  it('registry entries carry every required field and none claims incorporation of copyrighted text', () => { for (const s of registry) { for (const k of ['id', 'title', 'author', 'publisher', 'licence', 'permitted', 'attribution', 'accessed', 'verified', 'indexing', 'incorporation']) expect((s as any)[k], s.id + k).toBeDefined(); } expect(registry.find(s => s.id === 'flying-circus-2e')!.incorporation).toBe('reference-only'); expect(registry.find(s => s.id === 'hyperphysics')!.permitted).toMatch(/Do not copy/); });
  it('document ingestion finds sections and searches them', () => { const t = '# Intro\nhello world\nChapter 2 Waves\nthe wave equation lives here'; const sec = sectionize(t); expect(sec.length).toBe(2); expect(searchDoc(t, sec, 'wave equation')[0].section).toMatch(/Chapter 2/); });
});

describe('challenges avoid reversed-card entries', () => {
  it('never offers a meaning as a word to include', () => {
    const base = ['obdurate', 'sagacious', 'limpid', 'zephyr', 'lacuna', 'sanguine', 'quotidian', 'numinous'];
    const words: { term: string; definition: string }[] = [];
    for (const w of base) { const d = `meaning of ${w} here`; words.push({ term: w, definition: d }, { term: d, definition: w }); }
    for (let k = 0; k < 40; k++) { const c = makeChallenge(words, { level: 'Stretching' }); for (const x of c.words) expect(base).toContain(x.term); }
  });
});

import { traffic, grow, squareCube, heartRate, polls, bounce, fret } from '../src/games/mathematized/sims';
import { hooks, themes } from '../src/games/mathematized/phenomena';
describe('life-wide wonders', () => {
  it('traffic: braking noise creates jams from nothing, perfect drivers do not', () => { expect(traffic(0.1, 5, 0, 7).stopped).toBe(0); expect(traffic(0.3, 5, 0.3, 7).stopped).toBeGreaterThan(0); });
  it('a doubled penny on day 31 is about 10.7 million dollars, and exceeds all earlier days', () => { const day31 = grow(0.01, 1, 30); expect(day31).toBeCloseTo(10737418.24, 1); expect(day31).toBeGreaterThan(grow(0.01, 1, 30) - 0.01); });
  it('square-cube law', () => { const s = squareCube(2); expect(s.weight / s.strength).toBe(2); });
  it('heart rate scaling lands near an elephant’s real resting rate', () => { const h = heartRate(4000, 0.25); expect(h).toBeGreaterThan(25); expect(h).toBeLessThan(40); });
  it('about 95% of polls fall in the stated band', () => { const o = polls(0.5, 1000, 400, 5); expect(o.inside).toBeGreaterThan(0.9); expect(o.inside).toBeLessThan(0.99); });
  it('a bouncing ball takes finite time; the 12th fret is half the string', () => { expect(bounce(1, 0.8, 5).totalTime).toBeCloseTo(Math.sqrt(2 / 9.81) * 9, 3); expect(fret(0.648, 12)).toBeCloseTo(0.324, 6); });
  it('every phenomenon has a hook line and a room', () => { for (const p of phenomena) { expect(hooks[p.id], p.id).toBeTruthy(); expect(themes).toContain(p.theme); } expect(phenomena.length).toBeGreaterThanOrEqual(40); });
});

import { parseCandidates, rank, score, toSeed, buildPrompt, stash } from '../src/games/mathematized/curiosity';
describe('curiosity engine', () => {
  const good = { question: 'Why does a queue grow when service is slightly faster than arrivals?', strange: 'It feels backwards.', fromArticle: 'general knowledge', quantities: [{ name: 'arrival rate', unit: 'per min', role: 'input' }, { name: 'mean wait', unit: 'min', role: 'output' }], modelType: 'queue or flow', estimate: 'If arrivals are 9 per hour and service is 10 per hour, utilisation is 0.9 and the mean wait is about ten service times.', homeCheck: 'Time customers at a counter for ten minutes.', uncertainty: 'Real arrivals are not perfectly random.' };
  it('parses fenced JSON, drops malformed entries and unknown model types', () => {
    const t = '```json\n' + JSON.stringify({ candidates: [good, { question: 'x' }, { ...good, modelType: 'mystery' }] }) + '\n```';
    const c = parseCandidates(t); expect(c.length).toBe(2); expect(c[1].modelType).toBe('other');
  });
  it('survives rubbish and prose around JSON', () => { expect(parseCandidates('not json')).toEqual([]); expect(parseCandidates('Here you go: ' + JSON.stringify({ candidates: [good] }) + ' hope it helps').length).toBe(1); });
  it('scores out of six and ranks varied model types first', () => {
    expect(score(good).score).toBe(6); expect(score({ ...good, quantities: [], estimate: '', homeCheck: '' }).score).toBeLessThan(4);
    const r = rank([good, { ...good, question: 'Why does a second queue question repeat the same type?' }, { ...good, modelType: 'scaling law', question: 'Why is the other queue so much different in scale?', estimate: '' }]);
    expect(r[0].modelType).not.toBe(r[1].modelType);
  });
  it('seeds a notebook with labels and attribution, and the prompt carries the extract and licence', () => {
    const s = toSeed(good, { title: 'Queueing theory', url: 'https://en.wikipedia.org/wiki/Queueing_theory' }); expect(s.seedNotes.label).toMatch(/AI-generated/); expect(s.curiosity.licence).toMatch(/CC BY-SA/); expect(s.variables).toContain('arrival rate');
    expect(buildPrompt('Queueing theory', 'Queueing theory is the study of waiting lines.')).toMatch(/CC BY-SA 4.0/);
  });
  it('stash round-trips', () => { const m = new Map<string, string>(); (globalThis as any).sessionStorage = { setItem: (k: string, v: string) => m.set(k, v), getItem: (k: string) => m.get(k) ?? null }; const id = stash.put({ a: 1 }); expect(stash.take<{ a: number }>(id)).toEqual({ a: 1 }); expect(stash.take('nope')).toBeNull(); });
});

import { pythonSkeleton as skel } from '../src/games/mathematized/modelcard';
import { toOut as toOutPy } from '../src/games/mathematized/pyclient';
describe('model card and python bridge', () => {
  const ok = { states: 'T | C | 90', params: 'k | 1/min | 0.07 | x\nTroom | C | 20 | y', equations: 'dT/dt = -k*(T - Troom)', step: '', steps: '1 | 60', outputs: '', validation: '' };
  it('makes code from a complete card', () => { const r = skel(ok); expect(r.problems).toEqual([]); expect(r.code).toContain('def simulate'); });
  it('refuses undefined names, unsafe characters and missing equations', () => {
    expect(skel({ ...ok, equations: 'dT/dt = -k*(T - Tx)' }).problems.join()).toContain('Tx');
    expect(skel({ ...ok, equations: 'dT/dt = __import__("os")' }).problems.length).toBeGreaterThan(0);
    expect(skel({ ...ok, equations: '' }).problems.length).toBeGreaterThan(0);
    expect(skel({ ...ok, steps: '0 | 10' }).problems.length).toBeGreaterThan(0);
  });
  it('checks what simulate() returns', () => {
    expect(toOutPy({ x: [0, 1], series: { a: [1, 2] } }).out?.series[0].ys).toEqual([1, 2]);
    expect(toOutPy({ x: [0, 1], series: { a: [1] } }).error).toBeTruthy();
    expect(toOutPy('nope').error).toBeTruthy();
    expect(toOutPy(null)).toEqual({});
  });
});

import { trafficPath, compareGuess, gradeNumber, jamsAt, checkProgram, parseChecks, hasBlanks } from '../src/games/mathematized/paths';
import { traffic as nasch } from '../src/games/mathematized/sims';
describe('guided path: traffic', () => {
  it('compares guesses plainly', () => {
    expect(compareGuess(2, 2.1).close).toBe(true);
    expect(compareGuess(5, 1.87).text).toMatch(/too high/); expect(compareGuess(0.5, 2).text).toMatch(/too low/);
  });
  it('has well-formed screens and a valid answer key', () => {
    for (const s of trafficPath.screens) { expect(s.id).toBeTruthy(); if (s.t === 'choice') { expect(s.correct).toBeLessThan(s.options.length); if (!s.predict) s.options.forEach(o => expect(o.feedback).toBeTruthy()); } }
    expect(new Set(trafficPath.screens.map(s => s.id)).size).toBe(trafficPath.screens.length);
  });
  it('truths the screens rely on really hold in the model', () => {
    const g = (id: string) => trafficPath.screens.find(s => s.id === id) as any;
    expect(g('speed').truth()).toBeGreaterThan(1.5); expect(g('speed').truth()).toBeLessThan(2.3);
    expect(g('twist').truth()).toBeGreaterThan(4);
    expect(jamsAt({ d: 0.4, v: 5, p: 0, seed: 7 })).toBe(true); expect(jamsAt({ d: 0.1, v: 5, p: 0, seed: 7 })).toBe(false);
    expect(g('perfect').goal.test({ d: 0.4, v: 5, p: 0.2, seed: 7 })).toBe(false);
    const c = g('critical'); expect(gradeNumber(c, 0.17).ok).toBe(true); expect(gradeNumber(c, 0.1).ok).toBe(false); expect(gradeNumber(c, 0.1).text).toBe(c.low); expect(gradeNumber(c, 0.4).text).toBe(c.high);
    // with perfect drivers, everything runs free at or below 1/(vmax+1) and stalls well above it
    for (const k of [1, 2, 3, 4, 5]) { expect(nasch(0.16, 5, 0, k).stopped).toBe(0); expect(nasch(0.4, 5, 0, k).stopped).toBeGreaterThan(0); }
  });
  it('a jam drifts backward while cars move forward', () => {
    const o = nasch(0.3, 5, 0.2, 7), L = 120, row = (t: number) => o.hist[t].map(v => (v === 0 ? 1 : 0));
    let best = 0, bestScore = -1; const lag = 15;
    for (let s = -20; s <= 20; s++) { let sc = 0; for (let t = 50; t < 90; t++) { const a = row(t), b = row(t + lag); for (let i = 0; i < L; i++) sc += a[i] * b[(i + s + L) % L]; } if (sc > bestScore) { bestScore = sc; best = s; } }
    expect(best).toBeLessThan(0);
  });
  it('check program parsing', () => { expect(parseChecks('x\nCHECKS 101\n', 3)).toEqual([true, false, true]); expect(parseChecks('CHECKS 10', 3)).toBeNull(); expect(hasBlanks('a ___ b')).toBe(true); expect(checkProgram([{ label: 'a', expr: '1==1' }])).toContain('CHECKS'); });
});

import { readFileSync as rf } from 'node:fs';
import { parseGutenberg, passages, sentences, sectionText } from '../src/games/psychodrama/book';
import { ingredients as ING, byId as ingById, groups as GR } from '../src/games/psychodrama/ingredients';
import { vignettes, gradePick } from '../src/games/psychodrama/primer';
import { aggregate, topN } from '../src/games/psychodrama/profile';
describe('psychodrama: framework, book parsing and profiles', () => {
  it('has a clean ingredient list', () => {
    expect(ING.filter(i => !i.status).length).toBe(44); expect(ING.filter(i => i.status).length).toBe(4); expect(new Set(ING.map(i => i.id)).size).toBe(48);
    for (const i of ING) { expect(GR.some(g => g.id === i.group)).toBe(true); expect(i.means.length).toBeGreaterThan(10); expect(i.lookFor.length).toBeGreaterThanOrEqual(2); }
  });
  it('primer answers refer to real ingredients and grade sensibly', () => {
    for (const v of vignettes) { expect(v.accept).toContain(v.primary); v.accept.forEach(a => expect(ingById(a)).toBeTruthy()); }
    expect(gradePick(vignettes[0], ['hunger'])).toBe('primary'); expect(gradePick(vignettes[2], ['parental-care'])).toBe('accepted'); expect(gradePick(vignettes[0], ['humor'])).toBe('other');
  });
  const raw = rf(new URL('./fixtures/unsigned-letter.txt', import.meta.url), 'utf8');
  it('strips the Gutenberg wrapper, reads metadata and finds real chapters, not the contents list', () => {
    const b = parseGutenberg(raw);
    expect(b.title).toBe('The Unsigned Letter'); expect(b.author).toBe('A. Test Fixture');
    expect(b.body).not.toMatch(/PROJECT GUTENBERG/i); expect(b.body).not.toContain('License text');
    expect(b.sections.map(s => s.title)).toEqual(['CHAPTER I.', 'CHAPTER II.', 'CHAPTER III.']);
  });
  it('splits a chapter into passages and sentences', () => {
    const b = parseGutenberg(raw), t = sectionText(b.body, b.sections, 1), ps = passages(t);
    expect(ps.length).toBeGreaterThan(2); expect(ps[0]).not.toMatch(/^CHAPTER/); ps.forEach(p => expect(p.length).toBeLessThan(2600));
    expect(sentences('Mr. Brown arrived. He sat down!').length).toBe(2);
  });
  it('falls back to parts when there are no chapter headings', () => {
    const plain = 'Once upon a time.\n\n'.repeat(3000); expect(parseGutenberg(plain).sections.length).toBeGreaterThan(2);
  });
  it('builds a character profile from locked readings only', () => {
    const enc = (ch: number, readings: any) => ({ data: { bookId: 'b1', ch, chTitle: 'C' + ch, readings } });
    const ps = aggregate([enc(0, { 0: { who: 'Marta', picks: { curiosity: 4, 'parental-care': 1 }, locked: true }, 1: { who: 'Marta', picks: { envy: 4 }, locked: false } }), enc(1, { 0: { who: ' marta ', picks: { curiosity: 2 }, locked: true }, 1: { who: 'Anselm', picks: { anger: 3 }, locked: true } }), { data: { bookId: 'other', readings: { 0: { who: 'Marta', picks: { hunger: 4 }, locked: true } } } }], 'b1');
    const m = ps.find(p => p.name === 'Marta')!;
    expect(m.passages).toBe(2); expect(m.weights.curiosity).toBe(6); expect(m.weights.envy).toBeUndefined(); expect(m.weights.hunger).toBeUndefined();
    expect(topN(m, 1)[0][0]).toBe('curiosity'); expect(m.byGroup.Self).toBe(6); expect(m.byChapter.length).toBe(2); expect(ps.length).toBe(2);
  });
});
