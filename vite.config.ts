import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, writeFileSync, statSync, mkdirSync, copyFileSync, existsSync, createReadStream } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

// Self-hosts Pyodide (Python in the browser) in a versioned folder. It is NOT precached (about 12 MB);
// the service worker keeps it in a separate cache the first time the Python lab is used.
const PY_VERSION: string = JSON.parse(readFileSync('node_modules/pyodide/package.json', 'utf8')).version;
const PY_FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
function pyodide(): Plugin {
  const base = `/pyodide-v${PY_VERSION}/`;
  return {
    name: 'got-pyodide',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0], i = url.indexOf(base);
        if (i < 0) return next();
        const f = url.slice(i + base.length);
        if (!PY_FILES.includes(f)) return next();
        res.setHeader('Content-Type', f.endsWith('.wasm') ? 'application/wasm' : f.endsWith('.json') ? 'application/json' : f.endsWith('.zip') ? 'application/zip' : 'text/javascript');
        createReadStream(join('node_modules/pyodide', f)).pipe(res);
      });
    },
    closeBundle: { order: 'pre', handler() {
      const out = `dist/pyodide-v${PY_VERSION}`; mkdirSync(out, { recursive: true });
      for (const f of PY_FILES) { if (!existsSync(join('node_modules/pyodide', f))) throw new Error('Pyodide file missing: ' + f); copyFileSync(join('node_modules/pyodide', f), join(out, f)); }
    } },
  };
}
// Writes dist/sw.js with a precache list of every built file, so all games work offline.
function serviceWorker(): Plugin {
  return {
    name: 'got-sw', apply: 'build',
    closeBundle() {
      const walk = (d: string): string[] => readdirSync(d).flatMap(f => {
        const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p];
      });
      const hostFiles = ['_headers', '_redirects', '.assetsignore', 'wrangler.json'];
      const files = walk('dist').filter(f => !f.endsWith('sw.js') && !hostFiles.some(h => f.endsWith('/' + h)) && !f.includes('/pyodide-v')).sort();
      const hash = createHash('sha256');
      files.forEach(f => hash.update(f).update(readFileSync(f)));
      const list = ['./', ...files.map(f => './' + relative('dist', f))];
      const tpl = readFileSync('src/core/sw.template.js', 'utf8');
      writeFileSync('dist/sw.js', tpl.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(list)));
    },
  };
}
export default defineConfig({ base: './', define: { __PYODIDE_VERSION__: JSON.stringify(PY_VERSION) }, plugins: [react(), pyodide(), serviceWorker()] });
