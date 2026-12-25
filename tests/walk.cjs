// Screenshots: node tests/walk.cjs out path w h "sel@bottom|sel@top|y:123|js:..." [query]
const { chromium } = require('playwright-core'); const [, , out, path, w, h, steps, q = '3d=on'] = process.argv;
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }), mob = +w < 900, p = await b.newPage({ viewport: { width: +w, height: +h }, isMobile: mob, hasTouch: mob });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 300)));
  await p.goto('http://127.0.0.1:4173' + path + '?' + q); let i = 0;
  for (const s of steps.split('|')) { if (s.startsWith('wait:')) { await p.waitForTimeout(+s.slice(5)); if (s.endsWith('0')) continue; } else if (s.startsWith('js:')) await p.evaluate(s.slice(3)); else if (s !== 'now') { const [sel, at] = s.split('@'); await p.evaluate(([sel, at]) => { const r = document.querySelector(sel).getBoundingClientRect(), bar = innerWidth < 900 ? 84 : 48; scrollTo({ top: at === 'bottom' ? r.bottom + scrollY - innerHeight + bar : r.top + scrollY, behavior: 'instant' }); }, [sel, at]); }
    if (s !== 'now') await p.waitForTimeout(q === '3d=on' ? 2300 : 400); await p.screenshot({ path: `${out}-${String(i++).padStart(2, '0')}.png` }); }
  await b.close(); })();
