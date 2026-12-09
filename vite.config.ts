import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

// Writes dist/sw.js with a precache list of every built file, so all games work offline.
function serviceWorker(): Plugin {
  return {
    name: 'got-sw', apply: 'build',
    closeBundle() {
      const walk = (d: string): string[] => readdirSync(d).flatMap(f => {
        const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p];
      });
      const hostFiles = ['_headers', '_redirects', '.assetsignore', 'wrangler.json'];
      const files = walk('dist').filter(f => !f.endsWith('sw.js') && !hostFiles.some(h => f.endsWith('/' + h))).sort();
      const hash = createHash('sha256');
      files.forEach(f => hash.update(f).update(readFileSync(f)));
      const list = ['./', ...files.map(f => './' + relative('dist', f))];
      const tpl = readFileSync('src/core/sw.template.js', 'utf8');
      writeFileSync('dist/sw.js', tpl.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(list)));
    },
  };
}
export default defineConfig({ base: './', plugins: [react(), serviceWorker()] });
