import { lazy, type ComponentType } from 'react';
import type { Route } from './router';

export interface Game { slug: string; name: string; epigraph: string; blurb: string; glyph: string; View: ComponentType<{ route: Route }> }

/** To add a destination (including a wrapper round an existing experiment), add one entry here. */
export const games: Game[] = [
  { slug: 'wordiverse', name: 'Wordiverse', glyph: '¶', epigraph: 'The playground of words and expression.', blurb: 'Write poems that put your vocabulary and rhetoric to work.', View: lazy(() => import('../games/wordiverse')) },
  { slug: 'mathematized', name: 'Life Mathematized', glyph: '∮', epigraph: 'The mathematics hidden in ordinary life.', blurb: 'Build a model first. Then disturb a simulation and watch.', View: lazy(() => import('../games/mathematized')) },
  { slug: 'psychodrama', name: 'The Psychodrama', glyph: '◑', epigraph: 'Entering the minds of fictional characters.', blurb: 'Read closely, interpret, then reconsider.', View: lazy(() => import('../games/psychodrama')) },
  { slug: 'seesaw', name: 'The SeeSaw', glyph: '◬', epigraph: 'Learning to see what we overlook.', blurb: 'Illusions, memory scenes and your own images.', View: lazy(() => import('../games/seesaw')) },
  { slug: 'lingo', name: 'Lingo-lineages', glyph: 'ᛉ', epigraph: 'The lives of words, and how they shape ours.', blurb: 'Follow a word backwards and ask what it asks of you.', View: lazy(() => import('../games/lingo')) },
  { slug: 'archive', name: 'Archive of Wonder', glyph: '❦', epigraph: 'A repository of intellectual encounters.', blurb: 'Whatever you wished to keep, with its context.', View: lazy(() => import('../games/archive')) },
];
