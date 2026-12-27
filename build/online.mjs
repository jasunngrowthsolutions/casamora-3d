// Copies sample/ to online/ for GitHub Pages: full web address for the share picture, and a not-found page that works at any depth.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const base = 'https://jasunngrowthsolutions.github.io/casamora-3d/';
rmSync('online', { recursive: true, force: true }); cpSync('sample', 'online', { recursive: true }); writeFileSync('online/.nojekyll', '');
for (const n of readdirSync('online', { recursive: true }).filter((n) => n.endsWith('.html'))) { const f = join('online', n); let h = readFileSync(f, 'utf8').replace(/(property="og:image" content=")[./]*(?=img\/)/, `$1${base}`).replace(/<meta name="claude:search"[^>]*>\n?/, ''); if (n === '404.html') h = h.replace('<head>', `<head><base href="${base}">`).replace('href="#main"', `href="${base}404.html#main"`); writeFileSync(f, h); }
