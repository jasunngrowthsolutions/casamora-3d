// Turns the build in sample/ into a private preview: relative links with full file names, so it works
// from any folder, and every page asks search engines not to list it.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
const all = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(join(d, e.name)) : [join(d, e.name)]));
for (const f of all('sample').filter((n) => n.endsWith('.html'))) {
  const up = (relative(dirname(f), 'sample') || '.') + '/', home = f === join('sample', 'index.html');
  writeFileSync(f, readFileSync(f, 'utf8').replace(/href="\/#/g, home ? 'href="#' : `href="${up}index.html#`).replace(/href="\/([^"#]*\/)?"/g, (_, p = '') => `href="${up}${p}index.html"`).replace(/(href|src|content)="\/(?!\/)/g, `$1="${up}`).replace(/srcset="([^"]*)"/g, (_, s) => `srcset="${s.replace(/(^|, )\/img\//g, `$1${up}img/`)}"`)
    .replace(', viewport-fit=cover', '').replace('</title>', `</title>\n<meta name="claude:search" content="Website preview for Casa Mora, a gated landscaped community in Hanumangarh. A 3D campus drawn from the plan that visitors light by dragging the sun, with a scroll walk and pages for the estate, amenities, gallery and site visits.">`));
}
writeFileSync('sample/robots.txt', 'User-agent: *\nDisallow: /\n');
