# Games of Thought
A playground for the curious mind. Local-first PWA: React, TypeScript, Vite, Dexie (IndexedDB).

## Run
    npm install
    npm run dev        # development (no service worker)
    npm run build      # output in dist/
    npm run preview    # serve the build
    npm test           # unit tests
    python3 tests/e2e.py   # browser tests (needs Python Playwright, Pillow and a running preview)

## Publish and install
Upload the contents of `dist/` to any static HTTPS host (Netlify, Cloudflare Pages, GitHub Pages).
Open the address, then choose "Install app" (desktop Chrome/Edge, Android) or "Add to Home Screen" (iOS).
Data belongs to one browser at one address: if you change address, back up in the Archive and restore.

## AI companion (optional)
Settings (⚙) takes your own free Groq key. It is stored in that browser's localStorage only, never in the code,
backups or exports. Browser storage is shared by everything on the same origin, so host the app at its own
address. Do not hard-code a key. If you ever share the app widely, move calls behind a small serverless proxy.

## Structure
- `src/core`  registry, router, database, autosave, backup, service worker template
- `src/ui`    shared frame and theme
- `src/games` one folder per environment, loaded on demand

## Adding a destination or an existing experiment
Add one entry to `src/core/registry.ts` pointing at a component. For a standalone HTML experiment, put its
untouched files in `public/experiments/<name>/` and return an `<iframe src="./experiments/<name>/index.html">`.
It is then precached for offline use. External libraries loaded from a CDN would not work offline.
Saving its state to the Archive needs a small message bridge, written per experiment.

## Data
Schema version 1 (`src/core/db.ts`). Add new versions with an upgrade function; never edit old ones.
Restore merges and never overwrites.


## v0.3 changes

- **Wordiverse**: rhetorical library expanded to 83 figures in 15 groups, organised after Silva Rhetoricae (Gideon O. Burton, Brigham Young University, rhetoric.byu.edu; text licensed CC BY 3.0). Examples are original. Anki imports take only the Front field as the word; reversed cards are detected and skipped, with a field-selection option.
- **Life Mathematized**: 21 original phenomena, about 50 concepts, 12 original simulations plus the 5 earlier models, an eight-stage flexible investigation, 12 contextual companion actions, a source registry (Sources page), a knowledge network (concept pages) and a local document pathway for text you may lawfully use.
- Original questions only. Nothing is copied from, or attributed to, *The Flying Circus of Physics* or any other book. PhET and HyperPhysics are links only.
- Database schema v2 adds a local `docs` table; older data is untouched.


## v0.4 changes: curiosity engine and Python workshop

- **Curiosity engine** (Life Mathematized → Curiosities): fetches a Wikipedia summary live (credit, CC BY-SA 4.0 licence and history link shown, never stored). With your own Groq key, "Find questions in this" sends that summary to Groq and returns candidate questions to model. They are AI-generated and unverified; the "ready to model" score is a checklist, not a measure of interest. "Begin this question" opens a notebook seeded with the question, variables and labelled notes.
- **Formal model card** (Mathematise stage): state variables, parameters with sources, equations, method, outputs, validation plan. "Make Python from my card" generates a plain Euler-method simulation, refusing anything undefined or unsafe.
- **Python workshop** (`#/mathematized/pylab`): six lessons, plus an editor inside each notebook (saved and backed up). Python (Pyodide) runs in the browser in a separate thread, stops after 20 s, and works offline after the first use (about 12 MB, kept in its own `py-runtime` cache).
- Pyodide is self-hosted from `dist/pyodide-v<version>/` (copied by `vite.config.ts` from `node_modules/pyodide`), not precached.
- Tests: 52 unit (plus a real-Python test of the lessons), 80 browser checks.

## v0.5 changes: guided paths

- **Guided paths** (Life Mathematized home → Guided paths). Short sequences of single-idea screens: hook, predict, explore, check, guess, work it out, write the rule in Python. Wrong answers get specific explanations, hints come in levels, and nothing is a dead end (a try or two unlocks "Show me the answer").
- First exemplar: **Why does traffic jam with no accident?** (9 steps). Every claim in it is checked against the simulation in the unit tests, including that jams drift backward and that perfect drivers still jam above about 1/(top speed + 1).
- The code step is graded by real Python in the browser (Pyodide). Only hand-written items are ever graded; AI output is never an answer key.
- Progress is saved as an ordinary encounter (game `mathematized`, activity "Guided path"), so it is included in backup and restore. No schema change.
- Paths are defined in `src/games/mathematized/paths.ts`; the player is `pathplayer.tsx`. Adding a path means adding a `Path` object.
- Tests: 58 unit (including real-Python grading) and 93 browser checks (including a full run through the path, reload persistence, 360px width and keyboard selection).

## v0.6 changes: the Psychodrama, rebuilt around books and the Motivational-Ingredient Framework

- **Bring a book.** Upload a Project Gutenberg `.txt` or `.html` file (not EPUB). The licence header and footer are stripped for reading, chapters are detected (or the book is split into parts), and the text stays on this device (stored in the `docs` table with `kind: 'book'`, so it is included in backups).
- **Read in passages.** Tap the sentences that carry your evidence, name who is moved, choose up to three ingredients with a strength, say why, then lock the reading. After locking: a cue self-check, what cuts against your reading, a rival ingredient, and an optional second reading from Groq (sends only that passage; labelled AI-generated and unverified).
- **Character profiles** build across the whole book from your locked readings only: ingredient weights, group balance, how a character shifts by section, and what you have never named for them.
- **Framework guide and practice primer** (11 original vignettes with obvious cues, each graded as "one defensible reading").
- The earlier case studies remain, under "Earlier case studies", and old encounters still open.
- **Framework source and caveat.** Dubourg, Thouzeau, Beuchot, Bonard, Boyer, Chevallier, Clasen, … & Baumard (2026), *Carving Stories at Their Natural Joints*, Psychological Review. Names and groups follow the authors' April 2025 preprint (44 ingredients); the published paper has 48 and its four additions are not yet included. Definitions and cues are original wording. Edit `src/games/psychodrama/ingredients.ts` to complete the list.

## v0.6.1: Psychodrama fixes and the Learn page

- Fixed the name/definition spacing in the ingredient lists.
- Delete: a single passage's reading, a whole section's readings (reader), or any psychodrama record from the home page list (Deleting a kept record also removes it from the Archive of Wonder).
- **Learn the framework** (tabs: idea, how to read with a worked example, the six groups, all ingredients, what is missing, sources).
- Four ingredients reported in later papers using the 48-ingredient list are included and marked * (affiliation, explanation-seeking, parental protection, parental investment). They are not confirmed against the paper's Table 1; at least one more Self ingredient is unidentified. See the "What is missing" tab.
