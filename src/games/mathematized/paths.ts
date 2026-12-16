// Guided paths: short sequences of single-idea screens with immediate, specific feedback.
// Every graded item here is written and checked by hand. Nothing AI-generated is ever an answer key.
import { traffic, type P } from './sims';

export interface Opt { text: string; feedback: string }
export type Screen =
  | { t: 'hook'; id: string; title: string; body: string[]; sim?: { id: string; params: P } }
  | { t: 'choice'; id: string; q: string; options: Opt[]; correct: number; predict?: boolean; recall?: string; hints: string[]; why: string }
  | { t: 'guess'; id: string; q: string; min: number; max: number; step: number; unit: string; start: number; truth: () => number; hints: string[]; why: string }
  | { t: 'explore'; id: string; task: string; sim: string; params: P; controls: string[]; goal?: { text: string; test: (p: P) => boolean }; hints: string[]; why: string }
  | { t: 'number'; id: string; q: string; answer: number; tol: number; unit: string; low: string; high: string; hints: string[]; why: string }
  | { t: 'code'; id: string; intro: string; template: string; checks: { label: string; expr: string }[]; hints: string[]; solution: string; why: string };
export interface Path { id: string; title: string; hook: string; theme: string; concepts: string[]; screens: Screen[] }
export type Answers = Record<string, any>;

/** How a guess compares with the truth, in plain words. */
export function compareGuess(guess: number, truth: number): { close: boolean; text: string } {
  if (!(truth > 0)) return { close: guess === truth, text: guess === truth ? 'Exactly right.' : `The model gives ${truth}.` };
  const rel = Math.abs(guess - truth) / truth;
  if (rel <= 0.1) return { close: true, text: `Within 10% of the model (you said ${fmt(guess)}, the model gives ${fmt(truth)}).` };
  const f = guess > truth ? guess / truth : guess <= 0 ? Infinity : truth / guess;
  const dir = guess > truth ? 'too high' : 'too low';
  return { close: false, text: f === Infinity ? `You said ${fmt(guess)}; the model gives ${fmt(truth)}.` : `${f < 1.5 ? 'A little' : `${fmt(f)} times`} ${dir} (you said ${fmt(guess)}, the model gives ${fmt(truth)}).` };
}
const fmt = (v: number) => (+v.toPrecision(3)).toString();

export const gradeNumber = (s: Extract<Screen, { t: 'number' }>, v: number) =>
  !Number.isFinite(v) ? { ok: false, text: 'Enter a number.' } : Math.abs(v - s.answer) <= s.tol ? { ok: true, text: 'Yes.' } : { ok: false, text: v < s.answer ? s.low : s.high };

/** Python appended to the learner's code. It prints one line of 1s and 0s, one per check. */
export const checkProgram = (checks: { label: string; expr: string }[]) =>
  `\n__r = []\nfor __e in ${JSON.stringify(checks.map(c => c.expr))}:\n    try:\n        __r.append(bool(eval(__e)))\n    except Exception:\n        __r.append(False)\nprint("CHECKS", "".join("1" if x else "0" for x in __r))\n`;
export const parseChecks = (text: string, n: number): boolean[] | null => { const m = /CHECKS ([01]+)/.exec(text); return m && m[1].length === n ? [...m[1]].map(c => c === '1') : null; };
export const hasBlanks = (code: string) => /___/.test(code);

/** Mean over seeds 1..20, so the "typical" answer does not depend on one lucky seed. */
const typical = (d: number, v: number, p: number) => { let m = 0; for (let k = 1; k <= 20; k++) m += traffic(d, v, p, k).mean; return m / 20; };
export const jamsAt = (p: P) => traffic(p.d, p.v, p.p, p.seed).stopped >= 1;

const traffic0: P = { d: 0.2, v: 5, p: 0.2, seed: 7 };
export const trafficPath: Path = {
  id: 'traffic', title: 'Why does traffic jam with no accident?', theme: 'Cities & crowds', concepts: ['feedback', 'emergence'],
  hook: 'A jam with no accident, no roadworks and no one braking hard. Where does it come from?',
  screens: [
    { t: 'hook', id: 'hook', title: 'The jam with no cause', body: ['You have been driving on a busy road. Suddenly everyone slows, nearly stops, then speeds up again. You pass the spot where it began and there is nothing there: no crash, no lane closed, no police.', 'We will build the smallest model of traffic that can show this, and see what it says.'], sim: { id: 'traffic', params: traffic0 } },
    { t: 'choice', id: 'predict1', predict: true, q: 'Suppose every driver were perfect: never braking without a reason. Would the jams disappear?', correct: 1, hints: [], why: 'You will see what the model says in a moment. Keep your answer in mind.',
      options: [{ text: 'Yes, always', feedback: '' }, { text: 'Only if the road is not crowded', feedback: '' }, { text: 'No, never', feedback: '' }] },
    { t: 'guess', id: 'speed', q: 'A ring road, 25% of the road filled with cars, top speed 5, and drivers who brake needlessly a quarter of the time. What is the typical average speed of the cars?', min: 0, max: 5, step: 0.1, start: 2.5, unit: 'cells per step (top speed is 5)', truth: () => typical(0.25, 5, 0.25),
      hints: ['If nobody ever slowed, the average would be 5.', 'Think of how much of the time a car is stuck behind another.'], why: 'Cars average well below top speed even though the road is three-quarters empty, because slowing spreads. The model is rough, but the surprise is real.' },
    { t: 'explore', id: 'perfect', sim: 'traffic', params: { ...traffic0, p: 0 }, controls: ['d', 'p', 'v', 'seed'],
      task: 'Set the chance of needless braking to 0, so every driver is perfect. Now find a car density at which cars still end up stopped.',
      goal: { text: 'Found one: with perfect drivers, cars are still stopped.', test: p => p.p === 0 && jamsAt(p) },
      hints: ['Perfect drivers means braking chance 0.', 'Try a crowded road. Raise the density.', 'Look for bright dots in the picture, which are stopped cars.'], why: 'With no needless braking at all, a crowded road still jams. So bad driving is not the whole story.' },
    { t: 'choice', id: 'why', recall: 'predict1', q: 'With perfect drivers, jams still appear on a crowded road. Where must they come from?', correct: 1, hints: ['Look at your first prediction. Was it right?', 'Each car can only go as fast as the gap ahead allows.'],
      options: [{ text: 'A driver must have braked at random', feedback: 'Not here: braking chance is 0, so nobody brakes at random. Something else is slowing the cars.' }, { text: 'Cars are too close, so each must slow for the one ahead, and that spreads backward', feedback: 'Yes. A car must never hit the one ahead, so on a crowded road a small slowdown forces the car behind to slow too, and so on.' }, { text: 'Cars cannot accelerate fast enough', feedback: 'Acceleration does limit how fast a jam clears, but a sparse road with the same cars never jams. Crowding is the cause.' }],
      why: 'A jam is a property of the crowd, not of any one driver. Look back at your first prediction: the model says perfect drivers still jam if the road is crowded enough, and not if it is sparse.' },
    { t: 'choice', id: 'direction', q: 'Look at the picture: cars move forward (to the right). Which way does a jam itself move?', correct: 2, hints: ['Follow one dark clump downward through time.', 'Cars join at the back of a jam and leave from the front.'],
      options: [{ text: 'Forward, with the cars', feedback: 'Watch a clump over time: it does not travel with the cars.' }, { text: 'It stays in one place', feedback: 'Close, but over many steps the clumps drift. Follow one downward.' }, { text: 'Backward, against the cars', feedback: 'Yes. Cars leave the front of a jam as new ones join the back, so the jam as a whole drifts backward while every car moves forward.' }],
      why: 'A pattern can move in a different direction from the things that make it up. Waves do this too.' },
    { t: 'guess', id: 'twist', q: 'Now the twist. A nearly empty road (5% filled), but half of all drivers brake needlessly at each step. What is the typical average speed?', min: 0, max: 5, step: 0.1, start: 2.5, unit: 'cells per step (top speed is 5)', truth: () => typical(0.05, 5, 0.5),
      hints: ['On an empty road, is anyone ever close behind another car?'], why: 'Braking is not enough. On an empty road, slowdowns do not pile up, so crowding, not braking, makes the jam.' },
    { t: 'number', id: 'critical', q: 'With perfect drivers and top speed 5, jams begin once the road is crowded enough. Use the simulation: at roughly what density do cars start to get stuck? (Give it to two decimals.)', answer: 0.18, tol: 0.04, unit: '', low: 'At that density the cars still all run freely. Try a higher density with braking set to 0.', high: 'Jams already appear at a lower density. Try lowering it with braking set to 0.',
      hints: ['Set braking to 0 and raise density slowly, looking at the bright dots.', 'Try different seeds; the exact point wobbles a little.'],
      why: 'Each car needs its own cell plus 5 free cells ahead to run at top speed, so 6 cells per car: density 1/6 ≈ 0.17. More crowded than that and someone has to slow. In general, critical density = 1 / (top speed + 1).' },
    { t: 'code', id: 'code', intro: 'Write the two rules of the model in Python. A car speeds up by 1, but never above top speed and never beyond the gap ahead. Fill each ___ .',
      template: `def next_speed(v, gap, vmax):\n    # speed up by one, but never above vmax\n    # and never more than the gap ahead\n    return min(v + ___, ___, gap)\n\ndef critical_density(vmax):\n    # above this density, jams persist even with perfect drivers\n    return 1 / (vmax + ___)\n`,
      checks: [{ label: 'speeds up by one', expr: 'next_speed(0, 10, 5) == 1' }, { label: 'never above top speed', expr: 'next_speed(5, 10, 5) == 5' }, { label: 'never beyond the gap', expr: 'next_speed(3, 2, 5) == 2' }, { label: 'stopped when the gap is zero', expr: 'next_speed(0, 0, 5) == 0' }, { label: 'critical density for top speed 5', expr: 'abs(critical_density(5) - 1/6) < 1e-9' }],
      hints: ['The first blank is how much speed increases each step.', 'The second blank is the top speed variable.', 'The last blank is the car’s own cell, so one more than the free cells it needs.'],
      solution: `def next_speed(v, gap, vmax):\n    return min(v + 1, vmax, gap)\n\ndef critical_density(vmax):\n    return 1 / (vmax + 1)\n`, why: 'These two lines are the heart of the model. Everything else in the simulation is repeating them for many cars.' },
  ],
};
export const paths: Path[] = [trafficPath];
export const pathById = (id: string) => paths.find(p => p.id === id);
