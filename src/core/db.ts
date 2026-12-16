import Dexie, { type Table } from 'dexie';

/** The shared "Intellectual Encounter" record. `data` belongs to the owning game. */
export interface Encounter {
  id: string; game: string; activity: string; title: string;
  data: Record<string, any>; reflection: string; tags: string[];
  kept: boolean; createdAt: number; updatedAt: number;
}
export interface Word {
  id: string; term: string; definition: string;
  fields: Record<string, string>; tags: string[]; source: string; createdAt: number;
  recall?: { strength: number; last: number };
}
/** A document the user supplied for the Life Mathematized source pathway (e.g. their own lawful copy). Stays on this device. */
export interface Doc { id: string; kind?: string; title: string; author: string; licence: string; note: string; text: string; sections: { title: string; start: number }[]; createdAt: number }
export class GotDB extends Dexie {
  encounters!: Table<Encounter, string>;
  words!: Table<Word, string>;
  docs!: Table<Doc, string>;
  constructor(name = 'games-of-thought') {
    super(name);
    // Schema changes: add version(2).stores(...).upgrade(...). Never edit an earlier version.
    this.version(1).stores({ encounters: 'id, game, updatedAt', words: 'id, term' });
    this.version(2).stores({ encounters: 'id, game, updatedAt', words: 'id, term', docs: 'id, title' });
  }
}
export const db = new GotDB();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
