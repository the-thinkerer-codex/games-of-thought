/** Tiered, expandable source registry. Every entry records what was actually verified, and when.
 *  Nothing here is copied from any source: entries are links and bibliographic facts only. */
export type Tier = 1 | 2 | 3 | 4;
export type Indexing = 'not-indexed' | 'bibliographic-only' | 'link-only' | 'user-supplied-local';
export type Incorporation = 'reference-only' | 'linked-external' | 'not-incorporated' | 'user-supplied-local';
export interface Source {
  id: string; tier: Tier; title: string; author: string; publisher: string; url: string;
  subjects: string[]; level: string; type: string; licence: string; permitted: string; attribution: string;
  accessed: string; verified: string; sections: string[]; indexing: Indexing; incorporation: Incorporation; notes: string;
}
const D = '2026-12-08';
export const registry: Source[] = [
  { id: 'flying-circus-2e', tier: 1, title: 'The Flying Circus of Physics, 2nd edition', author: 'Jearl Walker', publisher: 'John Wiley & Sons (2006, ©2007)', url: 'https://engagedscholarship.csuohio.edu/scholbks/124',
    subjects: ['everyday physics', 'mechanics', 'optics', 'fluids', 'heat', 'sound', 'electricity'], level: 'General readers to introductory university', type: 'Book of questions with answers (ISBN 978-0-471-76273-7, 352 pp.)',
    licence: 'All rights reserved by the publisher and author (no open licence found; the institutional record states none)', permitted: 'Cite and link. Quote only briefly under ordinary fair-use norms. Questions and answers are NOT copied into this app.',
    attribution: 'Walker, J. (2007). The Flying Circus of Physics, 2nd ed. Wiley. ISBN 978-0-471-76273-7.', accessed: D, verified: `${D}: bibliographic facts confirmed on the publisher and university-library records. The Cleveland State record offers no full text and no rights statement.`,
    sections: ['Chapter list not verified here'], indexing: 'bibliographic-only', incorporation: 'reference-only',
    notes: 'The book is the inspiration for the spirit of this game. No question in this app is attributed to Walker. If you own a lawful copy, use the document pathway to search it privately on your device.' },
  { id: 'flying-circus-site', tier: 2, title: 'The Flying Circus of Physics: companion website (references, index, new material)', author: 'Jearl Walker', publisher: 'Author website', url: 'http://www.flyingcircusofphysics.com',
    subjects: ['references', 'index', 'everyday physics'], level: 'General', type: 'Companion website (reported to hold 11,000+ references and a detailed index)',
    licence: 'Not verified. The site could not be opened from this build environment, so its terms were not read.', permitted: 'Link out only. Do not copy, mirror or scrape.',
    attribution: 'Walker, J. The Flying Circus of Physics, companion website. flyingcircusofphysics.com', accessed: D, verified: `${D}: the address and its description come from the book's Wikipedia entry, which also lists a Wayback Machine copy. Not opened here.`,
    sections: [], indexing: 'link-only', incorporation: 'linked-external', notes: 'Open it in your own browser; it is the right place to follow a topic to its primary literature.' },
  { id: 'internet-archive-fc', tier: 1, title: 'Internet Archive copy of The Flying Circus of Physics (unverified)', author: 'Jearl Walker', publisher: 'Internet Archive', url: '',
    subjects: ['everyday physics'], level: 'General', type: 'Possible lending or scanned copy',
    licence: 'Unknown. Lending-library availability is not the same as an open licence.', permitted: 'None assumed. Not linked or used.',
    attribution: '—', accessed: D, verified: `${D}: Wikipedia mentions an Internet Archive text but gives no address; nothing was opened or confirmed.`,
    sections: [], indexing: 'not-indexed', incorporation: 'not-incorporated', notes: 'Recorded so the question is not lost. If you borrow a copy lawfully, read it there.' },
  { id: 'openstax-up', tier: 3, title: 'University Physics, Volumes 1–3', author: 'Ling, Sanny, Moebs (OpenStax)', publisher: 'OpenStax, Rice University', url: 'https://openstax.org/books/university-physics-volume-1/pages/preface',
    subjects: ['mechanics', 'waves', 'thermodynamics', 'electromagnetism', 'optics', 'modern physics'], level: 'Calculus-based university', type: 'Open textbook',
    licence: 'Creative Commons. Original 2016 text states CC BY 4.0; some current pages state CC BY-NC-SA 4.0 for the book and for third-party art. Check the licence on the exact page before any reuse.', permitted: 'Link to chapters. Reuse of any text or art only after checking that page’s licence and giving its attribution.',
    attribution: 'Access for free at openstax.org. © Rice University, OpenStax, under the licence shown on the page.', accessed: D, verified: `${D}: licence statements read in the prefaces (search extracts); the two statements differ by edition, so treated as unresolved.`,
    sections: ['Vol 1: mechanics, waves, sound', 'Vol 2: thermodynamics, electricity, magnetism', 'Vol 3: optics, modern physics'], indexing: 'link-only', incorporation: 'linked-external', notes: 'Used as a pointer for rigorous treatment. Nothing is copied.' },
  { id: 'openstax-hs', tier: 3, title: 'Physics (OpenStax, high school)', author: 'OpenStax', publisher: 'OpenStax, Rice University', url: 'https://openstax.org/books/physics/pages/preface',
    subjects: ['introductory physics'], level: 'High school', type: 'Open textbook', licence: 'Openly licensed (page-level attribution in captions; verify the exact licence per page)', permitted: 'Link. Reuse only after checking the licence and attribution shown.',
    attribution: 'OpenStax, Rice University (per page).', accessed: D, verified: `${D}: art-attribution policy read in the preface; licence code not confirmed in the extract.`, sections: [], indexing: 'link-only', incorporation: 'linked-external', notes: '' },
  { id: 'openstax-cp', tier: 3, title: 'College Physics 2e', author: 'OpenStax', publisher: 'OpenStax, Rice University', url: 'https://openstax.org/books/college-physics-2e/pages/preface',
    subjects: ['algebra-based physics'], level: 'Introductory college', type: 'Open textbook', licence: 'CC BY 4.0 for original illustrations (per the preface); third-party art carries its own licence', permitted: 'Link. Reuse with attribution after checking the item.',
    attribution: 'Copyright Rice University, OpenStax, under CC BY 4.0 (where stated).', accessed: D, verified: `${D}: attribution wording read in the preface.`, sections: [], indexing: 'link-only', incorporation: 'linked-external', notes: '' },
  { id: 'mit-ocw', tier: 3, title: 'MIT OpenCourseWare (physics courses)', author: 'MIT faculty (per course)', publisher: 'Massachusetts Institute of Technology', url: 'https://ocw.mit.edu/terms',
    subjects: ['classical mechanics', 'waves', 'electromagnetism', 'thermodynamics'], level: 'University', type: 'Course materials, videos, problem sets',
    licence: 'CC BY-NC-SA 4.0 unless a page says otherwise; some third-party items are all-rights-reserved and not covered', permitted: 'Link. Non-commercial reuse with attribution and share-alike; no use of the MIT name or logo to suggest endorsement.',
    attribution: "[Author]. [Course Title]. [Term]. Massachusetts Institute of Technology: MIT OpenCourseWare, https://ocw.mit.edu/. License: Creative Commons BY-NC-SA.", accessed: D, verified: `${D}: terms and citation format read on MIT's terms and support pages (search extracts).`,
    sections: [], indexing: 'link-only', incorporation: 'linked-external', notes: 'Check each item; "all rights reserved" items are viewable only.' },
  { id: 'phet', tier: 3, title: 'PhET Interactive Simulations', author: 'University of Colorado Boulder', publisher: 'PhET Project', url: 'https://phet.colorado.edu/en/licensing/html',
    subjects: ['mechanics', 'waves', 'optics', 'electricity', 'thermal'], level: 'Middle school to university', type: 'Interactive simulations',
    licence: 'CC BY 4.0 for HTML simulations; the PhET name and logo must stay visible; commercial use needs a separate licence. Terms changed for versions published after 29 March 2026.', permitted: 'Link out to the simulation page. This app does NOT embed or copy PhET: our simulations are original.',
    attribution: 'Simulation by PhET Interactive Simulations, University of Colorado Boulder, licensed under CC-BY-4.0 (https://phet.colorado.edu).', accessed: D, verified: `${D}: licence and attribution text read in PhET's licensing and help pages (search extracts).`,
    sections: [], indexing: 'link-only', incorporation: 'linked-external', notes: 'Embedding is possible under their terms, but a link is the safer, honest default for a local-first offline app.' },
  { id: 'hyperphysics', tier: 3, title: 'HyperPhysics', author: 'C. R. (Rod) Nave', publisher: 'Georgia State University', url: 'https://hyperphysics.gsu.edu/hbase/hph.html',
    subjects: ['general physics reference'], level: 'Introductory university', type: 'Concept-map reference website',
    licence: 'Copyright C. R. Nave; stated as not freeware; permission requests go to hyperphysics@gsu.edu', permitted: 'External reference link only. Do not copy, mirror or scrape.',
    attribution: 'Nave, C. R. HyperPhysics. Georgia State University. hyperphysics.gsu.edu', accessed: D, verified: `${D}: copyright notice read in search extracts of the site.`, sections: [], indexing: 'link-only', incorporation: 'reference-only', notes: 'Per the brief: treated as an external reference until permission is obtained.' },
  { id: 'wikipedia', tier: 4, title: 'Wikipedia (curiosity feed, on demand)', author: 'Wikipedia contributors', publisher: 'Wikimedia Foundation', url: 'https://www.mediawiki.org/wiki/Wikimedia_APIs/Content_reuse',
    subjects: ['general curiosities', 'mathematics', 'science', 'society'], level: 'General', type: 'Encyclopaedia summaries fetched live through the official REST interface',
    licence: 'Most text is CC BY-SA 4.0 (Wikimedia’s guidance says to check the licence at the bottom of the page)', permitted: 'Fetched when you ask and shown with the article title, a link to the article and history, and the licence. Not scraped, not stored; only the title and link are kept if you choose to model it.',
    attribution: 'Text from the Wikipedia article “[title]” by Wikipedia’s editors, CC BY-SA 4.0, https://en.wikipedia.org/wiki/[title]', accessed: D, verified: `${D}: licence and attribution rules read in Wikimedia’s content-reuse guidance. The live interface has not been tested from this build environment, only against a mock.`,
    sections: [], indexing: 'link-only', incorporation: 'linked-external', notes: 'Share-alike applies if you republish adapted text. Your own models and notes are not affected.' },
  { id: 'user-docs', tier: 4, title: 'Documents you add on this device', author: 'You', publisher: 'You', url: '',
    subjects: ['anything'], level: 'Any', type: 'User-supplied text (for example your own lawful copy of a book or your own notes)', licence: 'Yours to confirm: you attest you may use it', permitted: 'Stored and searched only on this device; included in your backups; never sent anywhere unless you copy from it yourself.',
    attribution: 'As you enter it.', accessed: D, verified: 'Not applicable', sections: [], indexing: 'user-supplied-local', incorporation: 'user-supplied-local', notes: 'The ingestion pathway: plain text or Markdown. PDFs must be converted to text first.' },
];
export const byTier = (t: Tier) => registry.filter(s => s.tier === t);
export const sourceById = (id: string) => registry.find(s => s.id === id);

/** Split user-supplied text into sections at Markdown headings or "Chapter N" lines. Offsets let a search hit name its section. */
export function sectionize(text: string) {
  const out: { title: string; start: number }[] = []; let pos = 0;
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (/^#{1,3}\s+\S/.test(t) || /^(chapter|section|part)\s+[\dIVXLC]+\b/i.test(t)) out.push({ title: t.replace(/^#+\s*/, '').slice(0, 90), start: pos });
    pos += line.length + 1;
  }
  return out;
}
export function searchDoc(text: string, sections: { title: string; start: number }[], q: string, max = 8) {
  const needle = q.trim().toLowerCase(); if (needle.length < 2) return [];
  const hay = text.toLowerCase(); const hits: { section: string; snippet: string }[] = []; let i = hay.indexOf(needle);
  while (i >= 0 && hits.length < max) {
    const sec = [...sections].reverse().find(s => s.start <= i)?.title ?? '(before first heading)';
    hits.push({ section: sec, snippet: (i > 60 ? '…' : '') + text.slice(Math.max(0, i - 60), i + needle.length + 100).replace(/\s+/g, ' ') + '…' });
    i = hay.indexOf(needle, i + needle.length + 100);
  }
  return hits;
}
