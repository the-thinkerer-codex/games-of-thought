import { useRef, useState } from 'react';
import type { Route } from '../../core/router';
import { Area, Head, Past, Session, open } from '../../ui/kit';
import { Assist } from '../../ui/assist';
import { Ebbinghaus, Kanizsa, Muller, Necker, OddOne, Room } from './scenes';

const list = [
  { id: 'room', title: 'The shelves', kind: 'Perception and memory', task: 'Study the shelves for as long as you like, then hide them and describe what was there. Look again and compare.', why: 'Recall tends to keep the gist and the surprising items, and to fill gaps with what seems plausible.', View: Room },
  { id: 'odd', title: 'One among many', kind: 'Attention and search', task: 'One mark differs in shape, not merely in rotation. Find it, and notice how you searched.', why: 'When a target shares its basic features with the distractors, search tends to proceed item by item or in small groups (see Treisman’s feature integration theory).', View: OddOne },
  { id: 'muller', title: 'Two lines', kind: 'Optical illusion', task: 'Compare the horizontal lines. Write what you see before measuring.', why: 'This is the Müller-Lyer illusion: the lines are equal. Explanations involving depth cues and averaging of the whole figure remain debated.', View: Muller },
  { id: 'ebbinghaus', title: 'Two centres', kind: 'Context and size', task: 'Compare the two central discs.', why: 'In the Ebbinghaus illusion the discs are equal. Surroundings influence judged size.', View: Ebbinghaus },
  { id: 'kanizsa', title: 'The unseen shape', kind: 'Figure and ground', task: 'List what is drawn. Then list what you see.', why: 'Kanizsa figures yield a triangle with contours that are not drawn: the visual system infers an occluding surface.', View: Kanizsa },
  { id: 'necker', title: 'The turning cube', kind: 'Ambiguity', task: 'Which face is nearest? Hold that view. Can you choose when it flips?', why: 'The Necker cube supports two depth interpretations of one drawing; perception alternates between them.', View: Necker },
];
async function shrink(file: File) {
  const img = await createImageBitmap(file); const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
}
export default function SeeSaw({ route }: { route: Route }) {
  const [err, setErr] = useState('');
  if (!route.id) return <><Head title="The SeeSaw" line="Learning to see what we ordinarily overlook." />
    <ul className="rows">{list.map(x => <li key={x.id}><button className="row" onClick={() => open('seesaw', { v: x.id, s: String(1 + Math.floor(Math.random() * 9999)) })}><b>{x.title}</b><span>{x.kind}</span></button></li>)}</ul>
    <label className="field"><span>Examine your own image</span><small>It stays on this device.</small><input type="file" accept="image/*" onChange={async e => {
      const f = e.target.files?.[0]; if (!f) return; try { const url = await shrink(f); sessionStorage.setItem('got-upload', url); open('seesaw', { v: 'own', n: f.name }); } catch { setErr('That image could not be read or is too large.'); } }} /></label>
    <p role="alert">{err}</p><Past game="seesaw" heading="Your observations" /></>;
  const seed = () => {
    const v = route.q.get('v'); const x = list.find(i => i.id === v);
    if (x) return { game: 'seesaw', activity: x.kind, title: x.title, data: { visual: v, seed: Number(route.q.get('s')) || 1, pins: [] } };
    const image = sessionStorage.getItem('got-upload');
    return v === 'own' && image ? { game: 'seesaw', activity: 'Your image', title: route.q.get('n') || 'My image', data: { visual: 'own', image, pins: [] } } : null;
  };
  return <Session key={route.id} id={route.id} seed={seed}>{(e, update) => <Look data={e.data} title={e.title} update={d => update({ data: d })} />}</Session>;
}
function Look({ data, title, update }: { data: any; title: string; update: (d: Record<string, any>) => void }) {
  const x = list.find(i => i.id === data.visual); const [hidden, setHidden] = useState(false); const stage = useRef<HTMLDivElement>(null);
  // The picture as a JPEG data URL, whether it was uploaded or drawn here.
  const picture = async () => {
    if (data.image) return data.image as string;
    const svg = stage.current?.querySelector('svg'); if (!svg) throw new Error('Show the picture before asking about it.');
    const copy = svg.cloneNode(true) as SVGElement; copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', '600'); copy.setAttribute('height', '400');
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy)); await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: 600, height: 400 }); c.getContext('2d')!.drawImage(img, 0, 0); return c.toDataURL('image/jpeg', 0.9);
  };
  const pins: { x: number; y: number; note: string }[] = data.pins;
  const field = (k: string, label: string, hint?: string) => <Area label={label} hint={hint} value={data[k]} onChange={v => update({ [k]: v })} />;
  return <><Head title={title} line={x?.kind ?? 'Your image'} /><p>{x?.task ?? 'Look for a full minute before writing. What is at the edges? What did you name without really examining?'}</p>
    {data.visual === 'room' && <button onClick={() => setHidden(!hidden)}>{hidden ? 'Look again' : 'Hide the shelves'}</button>}
    {hidden ? <p className="muted">Hidden. Describe from memory below.</p> : <div className="stage" ref={stage} onClick={ev => { const b = ev.currentTarget.getBoundingClientRect(); update({ pins: [...pins, { x: (ev.clientX - b.left) / b.width * 100, y: (ev.clientY - b.top) / b.height * 100, note: '' }] }); }}>
      {x ? <x.View seed={data.seed} /> : <img src={data.image} alt="The image you uploaded" />}
      {pins.map((p, i) => <span className="pin" key={i} style={{ left: p.x + '%', top: p.y + '%' }}>{i + 1}</span>)}</div>}
    <small>Tap the image to mark a region.</small> <button onClick={() => update({ pins: [...pins, { x: 50, y: 50, note: '' }] })}>Add a note without tapping</button>
    {pins.map((p, i) => <div className="bar" key={i}><b>{i + 1}</b><input style={{ flex: 1 }} aria-label={`Note ${i + 1}`} placeholder="What is here?" value={p.note} onChange={ev => update({ pins: pins.map((q, j) => j === i ? { ...q, note: ev.target.value } : q) })} /><button aria-label={`Remove mark ${i + 1}`} onClick={() => update({ pins: pins.filter((_, j) => j !== i) })}>×</button></div>)}
    {field('first', 'First impression')}{field('later', 'After looking longer', 'What changed? What had your expectations supplied?')}{field('other', 'Another way of organising what is there')}
    {x && <details><summary>The principle (read after observing)</summary><p>{x.why}</p></details>}
    <Assist data={data} update={p => update(p.data ?? {})} actions={[{ label: 'What might I have missed?', image: picture, prompt: `Look at this image and compare it with my observations. Point out two or three things I have not mentioned and ask one question that would make me look again. AI vision can be wrong about detail and geometry. My observations: ${[data.first, data.later, data.other, ...pins.map(p => p.note)].filter(Boolean).join(' / ') || 'none yet'}` }]} /></>;
}
