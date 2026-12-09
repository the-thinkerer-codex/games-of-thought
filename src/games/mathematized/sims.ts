/** Original lightweight simulations. Pure functions, so they can be tested without a browser.
 *  Every one states its idealisations; none is a substitute for an experiment. */
import { rng } from './math';

export interface Series { name: string; xs: number[]; ys: number[]; dashed?: boolean }
export interface Out { series: Series[]; x: string; y: string; readout: string[] }
export type P = Record<string, number>;
export interface PhysSim {
  id: string; name: string; equation: string; idealisations: string[];
  params: { k: string; label: string; min: number; max: number; step: number; def: number; unit?: string }[];
  run: (p: P) => Out;
}
const lin = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const G = 9.81;

/** Damped pendulum, RK4. Compared with the small-angle (linear) solution. */
export function pendulum(L: number, theta0Deg: number, damping: number, T = 10, dt = 0.01) {
  const f = (th: number, w: number) => [w, -(G / L) * Math.sin(th) - damping * w];
  let th = theta0Deg * Math.PI / 180, w = 0; const ts: number[] = [], ys: number[] = []; const crossings: number[] = [];
  for (let t = 0; t <= T + 1e-9; t += dt) {
    ts.push(t); ys.push(th * 180 / Math.PI);
    const k1 = f(th, w), k2 = f(th + dt / 2 * k1[0], w + dt / 2 * k1[1]), k3 = f(th + dt / 2 * k2[0], w + dt / 2 * k2[1]), k4 = f(th + dt * k3[0], w + dt * k3[1]);
    const nth = th + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); w += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    if (th > 0 && nth <= 0) crossings.push(t + dt * th / (th - nth)); th = nth;
  }
  const period = crossings.length > 1 ? (crossings[crossings.length - 1] - crossings[0]) / (crossings.length - 1) : NaN;
  return { ts, ys, period, small: 2 * Math.PI * Math.sqrt(L / G) };
}
/** Projectile with optional quadratic drag, semi-implicit Euler with small steps. */
export function projectile(v0: number, angleDeg: number, k: number, dt = 0.002) {
  const a = angleDeg * Math.PI / 180; let x = 0, y = 0, vx = v0 * Math.cos(a), vy = v0 * Math.sin(a), t = 0; const xs = [0], ys = [0];
  while (y >= 0 && t < 60) { const v = Math.hypot(vx, vy); vx += -k * v * vx * dt; vy += (-G - k * v * vy) * dt; x += vx * dt; y += vy * dt; t += dt; if (xs.length % 20 === 0) { xs.push(x); ys.push(Math.max(0, y)); } }
  return { xs, ys, range: x, time: t, vacuumRange: v0 * v0 * Math.sin(2 * a) / G };
}
/** Skater: L = Iω conserved. I = I0 + m r². */
export const skater = (I0: number, m: number, r1: number, r2: number, w1: number) => {
  const I1 = I0 + m * r1 * r1, I2 = I0 + m * r2 * r2; const w2 = w1 * I1 / I2;
  return { I1, I2, w2, k1: 0.5 * I1 * w1 * w1, k2: 0.5 * I2 * w2 * w2 };
};
/** Driven damped oscillator, steady-state amplitude. */
export const resonanceAmp = (w: number, w0: number, gamma: number, f = 1) => f / Math.sqrt((w0 * w0 - w * w) ** 2 + (gamma * w) ** 2);
/** Two coherent point sources: relative intensity on a distant screen at angle θ. */
export const twoSource = (theta: number, d: number, lambda: number) => Math.cos(Math.PI * d * Math.sin(theta) / lambda) ** 2;
/** Beat envelope of two equal-amplitude tones. */
export const beatSum = (t: number, f1: number, f2: number) => Math.sin(2 * Math.PI * f1 * t) + Math.sin(2 * Math.PI * f2 * t);
/** Random walk: mean squared displacement over many walkers (1D, ±1 steps). */
export function walkers(n: number, steps: number, seed: number) {
  const r = rng(seed); const pos = new Array(n).fill(0); const msd = [0];
  for (let s = 1; s <= steps; s++) { let sum = 0; for (let i = 0; i < n; i++) { pos[i] += r() < 0.5 ? -1 : 1; sum += pos[i] * pos[i]; } msd.push(sum / n); }
  return { msd, pos };
}
/** Newton cooling, optionally with a constant extra heat loss term (evaporation, crude). */
export const cooling = (T0: number, Ta: number, k: number, t: number) => Ta + (T0 - Ta) * Math.exp(-k * t);
/** Ray in air whose refractive index rises with height: n(y) = 1 + n0 − Δ·exp(−y/h). Returns ray height vs distance. */
export function mirage(eye: number, slopeDown: number, delta: number, h: number, dx = 0.05, X = 300) {
  const n = (y: number) => 1 + 2.9e-4 - delta * Math.exp(-Math.max(y, 0) / h);
  const dn = (y: number) => (delta / h) * Math.exp(-Math.max(y, 0) / h);
  let y = eye, s = -slopeDown; const xs = [0], ys = [y]; let hit = NaN, turn = NaN;
  for (let x = 0; x < X; x += dx) {
    const acc = (dn(y) / n(y)) * (1 + s * s); const prev = s; s += acc * dx; y += s * dx;
    if (prev < 0 && s >= 0 && isNaN(turn)) turn = x;
    if (y <= 0) { hit = x; break; } if (Math.round(x / dx) % 40 === 0) { xs.push(x); ys.push(y); }
  }
  return { xs, ys, hit, turn };
}
/** Doppler, source passing at perpendicular distance d at speed v. */
export const doppler = (f: number, c: number, v: number, d: number, t: number) => { const x = v * t; const cos = -x / Math.hypot(x, d); return f * c / (c - v * cos); };
/** Primary rainbow: deviation of a ray with incidence i (one internal reflection). */
export const rainbowDev = (iDeg: number, n: number) => { const i = iDeg * Math.PI / 180, r = Math.asin(Math.sin(i) / n); return 180 + 2 * iDeg - 4 * r * 180 / Math.PI; };

const out = (series: Series[], x: string, y: string, readout: string[]): Out => ({ series, x, y, readout });
export const physSims: PhysSim[] = [
  { id: 'pendulum', name: 'Pendulum', equation: 'θ″ = −(g/L) sin θ − c θ′ ; small angles: T ≈ 2π√(L/g)',
    idealisations: ['A point mass on a massless rod', 'Drag is linear in speed', 'No pivot friction, constant g = 9.81 m/s²'],
    params: [{ k: 'L', label: 'Length', min: 0.2, max: 5, step: 0.05, def: 1, unit: 'm' }, { k: 'a', label: 'Release angle', min: 2, max: 150, step: 1, def: 20, unit: '°' }, { k: 'c', label: 'Damping c', min: 0, max: 1, step: 0.01, def: 0 }, { k: 'm', label: 'Mass (does the model use it?)', min: 0.1, max: 10, step: 0.1, def: 1, unit: 'kg' }],
    run: p => { const o = pendulum(p.L, p.a, p.c); return out([{ name: 'angle', xs: o.ts, ys: o.ys }], 'time (s)', 'angle (°)', [`Measured period here: ${isNaN(o.period) ? 'too few swings' : o.period.toFixed(3) + ' s'}`, `Small-angle formula: ${o.small.toFixed(3)} s`, 'Mass is a slider on purpose: change it and watch what happens.']); } },
  { id: 'projectile', name: 'Projectile with drag', equation: 'a = −g ŷ − k|v| v (quadratic drag, k = ρC_dA / 2m)',
    idealisations: ['Flat ground, no wind or spin', 'Drag is quadratic with constant k', 'Point object'],
    params: [{ k: 'v', label: 'Launch speed', min: 2, max: 40, step: 0.5, def: 15, unit: 'm/s' }, { k: 'a', label: 'Launch angle', min: 5, max: 85, step: 1, def: 45, unit: '°' }, { k: 'k', label: 'Drag k', min: 0, max: 0.5, step: 0.005, def: 0.05, unit: '1/m' }],
    run: p => { const o = projectile(p.v, p.a, p.k); const a = projectile(p.v, p.a, 0); return out([{ name: 'with drag', xs: o.xs, ys: o.ys }, { name: 'no drag', xs: a.xs, ys: a.ys, dashed: true }], 'distance (m)', 'height (m)', [`Range with drag: ${o.range.toFixed(1)} m`, `Range without drag: ${o.vacuumRange.toFixed(1)} m`, `Landing is steeper than launch when drag acts.`]); } },
  { id: 'skater', name: 'Spinning skater', equation: 'I₁ω₁ = I₂ω₂, I = I₀ + m r²',
    idealisations: ['No external torque (frictionless ice)', 'Arms as two point masses at radius r', 'Rigid body otherwise'],
    params: [{ k: 'I', label: 'Body moment I₀', min: 0.5, max: 3, step: 0.1, def: 1.2, unit: 'kg m²' }, { k: 'm', label: 'Arm mass (total)', min: 1, max: 12, step: 0.5, def: 6, unit: 'kg' }, { k: 'r1', label: 'Arms out radius', min: 0.3, max: 0.9, step: 0.05, def: 0.7, unit: 'm' }, { k: 'r2', label: 'Arms in radius', min: 0.05, max: 0.4, step: 0.01, def: 0.15, unit: 'm' }, { k: 'w', label: 'Initial spin', min: 0.5, max: 8, step: 0.1, def: 2, unit: 'rad/s' }],
    run: p => { const o = skater(p.I, p.m, p.r1, p.r2, p.w); const rs = lin(0.05, 0.9, 40); return out([{ name: 'ω after pulling in to r', xs: rs, ys: rs.map(r => skater(p.I, p.m, p.r1, r, p.w).w2) }], 'arm radius r₂ (m)', 'spin ω₂ (rad/s)', [`Spin: ${p.w.toFixed(2)} → ${o.w2.toFixed(2)} rad/s`, `Kinetic energy: ${o.k1.toFixed(2)} → ${o.k2.toFixed(2)} J (the difference is work done by the skater)`]); } },
  { id: 'gyro', name: 'Gyroscope precession', equation: 'Ω = m g r / (I ω)  (fast spin)',
    idealisations: ['Fast spin: ω ≫ Ω', 'Axis nearly horizontal, ignoring nutation', 'Symmetric rigid rotor'],
    params: [{ k: 'm', label: 'Mass', min: 0.05, max: 1, step: 0.01, def: 0.3, unit: 'kg' }, { k: 'r', label: 'Pivot to centre of mass', min: 0.02, max: 0.2, step: 0.005, def: 0.08, unit: 'm' }, { k: 'I', label: 'Moment of inertia', min: 0.0005, max: 0.01, step: 0.0001, def: 0.002, unit: 'kg m²' }, { k: 'w', label: 'Spin ω', min: 20, max: 400, step: 5, def: 150, unit: 'rad/s' }],
    run: p => { const ws = lin(20, 400, 40); const om = (w: number) => p.m * G * p.r / (p.I * w); return out([{ name: 'precession rate Ω', xs: ws, ys: ws.map(om) }], 'spin ω (rad/s)', 'precession Ω (rad/s)', [`Ω = ${om(p.w).toFixed(2)} rad/s, one turn every ${(2 * Math.PI / om(p.w)).toFixed(1)} s`, om(p.w) > 0.2 * p.w ? 'Warning: Ω is not small compared with ω; the fast-spin formula is unreliable here.' : 'Fast-spin condition holds (Ω ≪ ω). Slower spin, faster precession.']); } },
  { id: 'resonance', name: 'Driven oscillator (resonance)', equation: 'A(ω) = (F/m) / √((ω₀² − ω²)² + (γω)²)',
    idealisations: ['Linear restoring force and linear damping', 'Steady state only (transients ignored)', 'One degree of freedom'],
    params: [{ k: 'w0', label: 'Natural frequency ω₀', min: 1, max: 10, step: 0.1, def: 5, unit: 'rad/s' }, { k: 'g', label: 'Damping γ', min: 0.05, max: 5, step: 0.05, def: 0.5 }, { k: 'w', label: 'Driving ω (marked)', min: 0.5, max: 12, step: 0.1, def: 4, unit: 'rad/s' }],
    run: p => { const ws = lin(0.2, 12, 200); const A = ws.map(w => resonanceAmp(w, p.w0, p.g)); const peak = ws[A.indexOf(Math.max(...A))]; return out([{ name: 'amplitude', xs: ws, ys: A }], 'driving frequency ω (rad/s)', 'amplitude (arb.)', [`At ω = ${p.w}: amplitude ${resonanceAmp(p.w, p.w0, p.g).toFixed(3)}`, `Peak near ω ≈ ${peak.toFixed(2)} (theory: ω₀√(1 − γ²/2ω₀²) when small damping)`, `Static response (ω→0): ${resonanceAmp(0.001, p.w0, p.g).toFixed(3)}`]); } },
  { id: 'interference', name: 'Two-source interference', equation: 'I ∝ cos²(π d sin θ / λ)',
    idealisations: ['Two identical coherent point sources', 'Far-field (screen far away)', 'Single wavelength, equal amplitudes'],
    params: [{ k: 'd', label: 'Source separation d', min: 0.5, max: 10, step: 0.1, def: 3, unit: 'λ-units' }, { k: 'l', label: 'Wavelength λ', min: 0.5, max: 2, step: 0.05, def: 1 }],
    run: p => { const th = lin(-Math.PI / 2, Math.PI / 2, 400); const n = Math.floor(p.d / p.l); return out([{ name: 'intensity', xs: th.map(t => t * 180 / Math.PI), ys: th.map(t => twoSource(t, p.d, p.l)) }], 'angle θ (°)', 'relative intensity', [`Bright fringes: sin θ = m λ / d, so up to |m| ≤ ${n}`, 'Larger d packs the fringes closer together.', 'Real sources fade with angle; this idealisation does not.']); } },
  { id: 'beats', name: 'Beats', equation: 'sin(2πf₁t) + sin(2πf₂t) = 2 cos(π(f₁−f₂)t) sin(π(f₁+f₂)t)',
    idealisations: ['Two pure tones of equal amplitude', 'Linear superposition', 'No room acoustics'],
    params: [{ k: 'f1', label: 'Tone 1', min: 5, max: 30, step: 0.5, def: 20, unit: 'Hz (scaled)' }, { k: 'f2', label: 'Tone 2', min: 5, max: 30, step: 0.5, def: 22, unit: 'Hz (scaled)' }],
    run: p => { const ts = lin(0, 2, 1200); return out([{ name: 'sum', xs: ts, ys: ts.map(t => beatSum(t, p.f1, p.f2)) }], 'time (s)', 'signal', [`Beat frequency |f₁ − f₂| = ${Math.abs(p.f1 - p.f2).toFixed(2)} per second`, 'Tones are scaled to be visible; real pitches are hundreds of Hz, the beat rule is the same.']); } },
  { id: 'diffusion', name: 'Random walk and diffusion', equation: '⟨x²⟩ = N ℓ² (random walk) ⇔ ⟨x²⟩ = 2 D t',
    idealisations: ['Independent walkers, unit steps, equal probability each way', 'One dimension', 'No drift, no walls'],
    params: [{ k: 'n', label: 'Walkers', min: 20, max: 1000, step: 20, def: 300 }, { k: 's', label: 'Steps', min: 20, max: 600, step: 10, def: 200 }, { k: 'seed', label: 'Random seed', min: 1, max: 50, step: 1, def: 4 }],
    run: p => { const o = walkers(p.n, p.s, p.seed); const xs = o.msd.map((_, i) => i); return out([{ name: 'mean of x²', xs, ys: o.msd }, { name: 'theory N', xs, ys: xs, dashed: true }], 'steps N', '⟨x²⟩', [`After ${p.s} steps: ⟨x²⟩ = ${o.msd.at(-1)!.toFixed(1)} (theory ${p.s})`, `Typical distance √⟨x²⟩ = ${Math.sqrt(o.msd.at(-1)!).toFixed(1)} steps, far less than ${p.s}.`]); } },
  { id: 'cooling', name: 'Cooling of a hot drink', equation: 'T(t) = Tₐ + (T₀ − Tₐ) e^(−kt)',
    idealisations: ['Heat loss proportional to the temperature difference', 'Uniform temperature in the cup (well stirred)', 'Constant room temperature, no evaporation'],
    params: [{ k: 'T0', label: 'Start', min: 40, max: 100, step: 1, def: 90, unit: '°C' }, { k: 'Ta', label: 'Room', min: 0, max: 30, step: 1, def: 20, unit: '°C' }, { k: 'k', label: 'k', min: 0.005, max: 0.2, step: 0.005, def: 0.04, unit: '1/min' }],
    run: p => { const ts = lin(0, 90, 91); return out([{ name: 'temperature', xs: ts, ys: ts.map(t => cooling(p.T0, p.Ta, p.k, t)) }], 'minutes', '°C', [`Half of the gap to room temperature is lost every ${(Math.log(2) / p.k).toFixed(1)} min`, `After 30 min: ${cooling(p.T0, p.Ta, p.k, 30).toFixed(1)} °C`, 'Compare with your own cup: does it keep this exponential shape?']); } },
  { id: 'mirage', name: 'Ray bending over hot ground', equation: 'y″ ≈ (1/n) dn/dy · (1 + y′²),  n = 1 + 2.9×10⁻⁴ − Δ e^(−y/h)',
    idealisations: ['Horizontally uniform air, flat ground', 'Index deficit decays exponentially with height', 'Geometric optics; no turbulence (real mirages shimmer)'],
    params: [{ k: 'e', label: 'Eye height', min: 0.5, max: 3, step: 0.1, def: 1.6, unit: 'm' }, { k: 's', label: 'Ray slope downward', min: 0.002, max: 0.03, step: 0.001, def: 0.008 }, { k: 'd', label: 'Ground index deficit Δ (×10⁻⁵)', min: 0, max: 10, step: 0.5, def: 5 }, { k: 'h', label: 'Layer thickness h', min: 0.05, max: 0.5, step: 0.01, def: 0.15, unit: 'm' }],
    run: p => { const o = mirage(p.e, p.s, p.d * 1e-5, p.h); const flat = mirage(p.e, p.s, 0, p.h); return out([{ name: 'hot ground', xs: o.xs, ys: o.ys }, { name: 'uniform air', xs: flat.xs, ys: flat.ys, dashed: true }], 'distance (m)', 'ray height (m)', [isNaN(o.hit) ? (isNaN(o.turn) ? 'Ray stays aloft.' : `The ray turns upward at ${o.turn.toFixed(0)} m without touching the ground: this is the "wet road" picture reaching your eye.`) : `The ray hits the ground at ${o.hit.toFixed(0)} m (uniform air: ${isNaN(flat.hit) ? 'far' : flat.hit.toFixed(0) + ' m'}).`, 'Steeper rays reach the ground; shallow rays are bent back up.']); } },
  { id: 'doppler', name: 'Doppler shift of a passing siren', equation: "f′ = f c / (c − v cos θ),  cos θ = −x / √(x² + d²)",
    idealisations: ['Straight-line motion at constant speed', 'Still air, constant sound speed c', 'Stationary listener at distance d from the road'],
    params: [{ k: 'f', label: 'Siren frequency', min: 300, max: 1500, step: 10, def: 700, unit: 'Hz' }, { k: 'v', label: 'Speed', min: 5, max: 60, step: 1, def: 25, unit: 'm/s' }, { k: 'd', label: 'Distance from road', min: 2, max: 100, step: 1, def: 10, unit: 'm' }, { k: 'c', label: 'Speed of sound', min: 320, max: 360, step: 1, def: 343, unit: 'm/s' }],
    run: p => { const ts = lin(-5, 5, 400); return out([{ name: 'heard frequency', xs: ts, ys: ts.map(t => doppler(p.f, p.c, p.v, p.d, t)) }], 'time from closest approach (s)', 'frequency (Hz)', [`Far approach: ${(p.f * p.c / (p.c - p.v)).toFixed(0)} Hz; far recession: ${(p.f * p.c / (p.c + p.v)).toFixed(0)} Hz`, 'A smaller d makes the change more abrupt.']); } },
  { id: 'rainbow', name: 'Rainbow angle', equation: 'D(i) = 180° + 2i − 4r, sin i = n sin r; rainbow at minimum D',
    idealisations: ['Spherical drops, one internal reflection', 'Geometric optics (no diffraction, so no supernumerary bows)', 'Single refractive index per colour'],
    params: [{ k: 'n', label: 'Refractive index of water', min: 1.32, max: 1.36, step: 0.001, def: 1.333 }],
    run: p => { const is = lin(30, 85, 200); const D = is.map(i => rainbowDev(i, p.n)); const m = Math.min(...D); const im = is[D.indexOf(m)]; return out([{ name: 'deviation D', xs: is, ys: D }], 'incidence angle i (°)', 'deviation D (°)', [`Minimum deviation ${m.toFixed(1)}° at i ≈ ${im.toFixed(1)}°, so the bow is ${(180 - m).toFixed(1)}° from the antisolar point`, 'Rays pile up near the minimum: that concentration is the bright bow.', 'Try n = 1.331 (red) and 1.343 (violet): red lies outside violet.']); } },
];
export const simById = (id: string) => physSims.find(s => s.id === id);
export const defaults = (s: PhysSim): P => Object.fromEntries(s.params.map(q => [q.k, q.def]));
