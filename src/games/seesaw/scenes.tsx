import { rng } from '../mathematized/math';
const ink = '#22212b', bg = '#efe7d6';
const Frame = ({ children, label }: { children: React.ReactNode; label: string }) => <svg viewBox="0 0 600 400" role="img" aria-label={label}><rect width="600" height="400" fill={bg} />{children}</svg>;
const fin = (x: number, y: number, d: number) => <path d={`M${x + d},${y - 22}L${x},${y}L${x + d},${y + 22}`} fill="none" stroke={ink} strokeWidth="4" />;
export function Muller() { return <Frame label="Two horizontal lines with arrow fins"><path d="M150,130H450M150,270H450" stroke={ink} strokeWidth="4" />{fin(150, 130, 28)}{fin(450, 130, -28)}{fin(150, 270, -28)}{fin(450, 270, 28)}</Frame>; }
export function Ebbinghaus() {
  const ring = (cx: number, n: number, d: number, r: number) => Array.from({ length: n }, (_, i) => <circle key={i} cx={cx + d * Math.cos(i * 2 * Math.PI / n)} cy={200 + d * Math.sin(i * 2 * Math.PI / n)} r={r} fill="#8f8bc4" />);
  return <Frame label="Two central circles with surrounding circles">{ring(165, 6, 95, 40)}{ring(450, 8, 54, 15)}<circle cx="165" cy="200" r="28" fill="#a9673f" /><circle cx="450" cy="200" r="28" fill="#a9673f" /></Frame>;
}
export function Kanizsa() {
  const pts = [[300, 90], [180, 298], [420, 298]];
  return <Frame label="Three notched discs">{pts.map(([x, y]) => { const a = Math.atan2(229 - y, 300 - x); const p = (o: number) => `${x + 45 * Math.cos(a + o)},${y + 45 * Math.sin(a + o)}`; return <path key={x} d={`M${x},${y}L${p(Math.PI / 6)}A45,45 0 1 1 ${p(-Math.PI / 6)}Z`} fill={ink} />; })}</Frame>;
}
export function Necker() { return <Frame label="Wireframe cube"><path d="M170,140h180v180H170zM250,70h180v180H250zM170,140l80,-70M350,140l80,-70M350,320l80,-70M170,320l80,-70" fill="none" stroke={ink} strokeWidth="3" /></Frame>; }
export function OddOne({ seed }: { seed: number }) {
  const r = rng(seed), odd = Math.floor(r() * 96);
  return <Frame label="A field of similar marks containing one that differs">{Array.from({ length: 96 }, (_, i) => <path key={i} d={i === odd ? 'M-12,-12V12H12' : 'M-12,-12H12M0,-12V12'} stroke={ink} strokeWidth="3" fill="none" transform={`translate(${35 + (i % 12) * 48},${40 + Math.floor(i / 12) * 46}) rotate(${Math.floor(r() * 4) * 90})`} />)}</Frame>;
}
export function Room({ seed }: { seed: number }) {
  const r = rng(seed), cols = ['#a9673f', '#4d6b7a', '#6f8560', '#7b5f8e'];
  return <Frame label="A composed arrangement of objects on shelves">{[130, 250, 370].map(y => <rect key={y} x="30" y={y} width="540" height="8" fill={ink} />)}
    {[130, 250, 370].flatMap(y => Array.from({ length: 5 }, (_, i) => { const x = 85 + i * 108 + r() * 20, c = cols[Math.floor(r() * 4)], k = Math.floor(r() * 4), s = 25 + r() * 20;
      return k === 0 ? <circle key={`${y}-${i}`} cx={x} cy={y - s} r={s} fill={c} /> : k === 1 ? <rect key={`${y}-${i}`} x={x - s / 2} y={y - s * 2} width={s} height={s * 2} fill={c} /> : k === 2 ? <path key={`${y}-${i}`} d={`M${x - s},${y}L${x},${y - s * 2}L${x + s},${y}Z`} fill={c} /> :
        <g key={`${y}-${i}`}><rect x={x - 3} y={y - 45} width="6" height="45" fill={ink} /><ellipse cx={x} cy={y - 60} rx={s * .8} ry="20" fill={c} /></g>; }))}</Frame>;
}
