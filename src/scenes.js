// Drives the campus: scroll walk on the home page, plan desk on the estate page, places on the amenities page.
import { Stage } from './three/stage.js';
import { HOME, WALK, PLACES, skyOf } from '../data/site.js';
import { makeDock } from './dock.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const lerp = (a, b, t) => a + (b - a) * t, soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, BASE = { cx: 0, cy: 0, cz: 0, r: 1.4, az: -.6, el: .5, explode: 0, sx: 0, sy: 0 };
export async function start(slot, { forced, calm, setSun, progress, wait }) {
  const stage = window.__stage = new Stage({ forced }), view = slot.dataset.view, story = $('.story'); progress(.6);
  const tall = () => slot.clientWidth / slot.clientHeight < .85, shotOf = (o) => { const q = { ...BASE, ...o.shot, ...(tall() ? { sx: 0, ...o.phone } : {}) }, gap = Math.min(.5, Math.max(1.6 - slot.clientWidth / slot.clientHeight, (880 - slot.clientHeight) / 420));
    if (o.open && slot.clientHeight < 520 && !tall()) { q.r = 1.5; q.sx = 0; q.sy = -.14; } else if (o.open && !tall() && gap > 0) { q.r *= 1 + gap * .55; q.sy -= gap * .42; } return q; }; // squarer windows: smaller and lower, clear of the headline
  let dock = null; stage.onretire = () => { dock?.remove(); dock = null; root.classList.remove('live', 'will3d'); };
  await stage.prepare(slot.dataset.model); progress(.95);
  const M = await stage.show(slot, slot.dataset.model, slot.dataset.field, null); if (!M) throw new Error('no model'); M.onready = () => stage.render();
  const fit = () => { M.wide = tall() ? .1 : view === 'places' ? 1.1 : 1.5; }; fit(); root.classList.add('live'); progress(1);
  const go = () => (calm ? stage.jump() : stage.wake()); let own = null, chapter = 0, spots = [], place = 0;
  /* where to look */
  const aim = (s) => { Object.assign(stage.t, s); };
  const measure = () => { if (view !== 'walk') return; spots = [0, ...$$('.ch', story).map((c) => c.getBoundingClientRect().bottom + scrollY - innerHeight)]; };
  const shots = () => [HOME, ...WALK];
  const walk = () => { const L = shots(), y = scrollY; let i = 0; while (i < spots.length - 2 && y >= spots[i + 1]) i++; const f = soft((((y - spots[i]) / (spots[i + 1] - spots[i])) - .1) / .8), a = shotOf(L[i]), b = shotOf(L[i + 1]), s = {}; for (const k in BASE) s[k] = lerp(a[k], b[k], f);
    // pull back a little mid-way so long moves read as flight, not as a slide through walls
    const far = Math.hypot(a.cx - b.cx, a.cz - b.cz); s.r += Math.sin(f * Math.PI) * far * .16; s.el += Math.sin(f * Math.PI) * Math.min(.22, far * .1); aim(s);
    const near = f > .5 ? i + 1 : i; if (near !== chapter) { chapter = near; own = null; stage.t.yaw = 0; dock?.set(near); } stage.t.sun = own ?? lerp(L[i].sun, L[i + 1].sun, f); dock?.follow(s, stage.t.sun); sky(); if (own === null) setSun($('#hero-sun'), stage.t.sun); };
  const sky = () => { root.dataset.sky = skyOf(stage.t.sun); };
  const desk = { drawn: false, lift: false }, deskAim = () => { const t = tall(); aim(shotOf(desk.drawn ? { shot: { cx: 0, cy: 0, cz: .08, r: 1.62, az: 0, el: 1.29, sx: 0, sy: -.02 }, phone: { cx: -.1, cz: 0, r: 2.9, az: -1.571, el: 1.29, sy: 0 } } : desk.lift ? { ...WALK[5], shot: { ...WALK[5].shot, sx: .04, sy: -.02 }, phone: { ...WALK[5].phone, sy: 0 } } : { ...HOME, shot: { ...HOME.shot, sx: .06, sy: -.04 }, phone: { ...HOME.phone, sy: t ? -.03 : 0 } })); stage.t.grow = desk.drawn ? 0 : 1; };
  const update = () => { if (view === 'walk') walk(); else if (view === 'desk') deskAim(); else { const p = PLACES[place], s = shotOf({ shot: p.shot, phone: { ...p.shot, ...p.phone } }); aim(s); } go(); };
  addEventListener('sun', (e) => { own = e.detail; stage.t.sun = own; sky(); go(); });
  if (view === 'desk') { const a = $('[data-plan]'), b = $('[data-lift]'), paint = () => { a.setAttribute('aria-pressed', desk.drawn); a.textContent = desk.drawn ? 'Stand it up' : 'Show as drawn'; b.setAttribute('aria-pressed', desk.lift); b.textContent = desk.lift ? 'Lower the avenues' : 'Lift the avenues'; stage.t.yaw = 0; slot.closest('.desk').classList.toggle('busy', desk.drawn || desk.lift); deskAim(); go(); }; a.onclick = () => { desk.drawn = !desk.drawn; desk.lift = false; paint(); }; b.onclick = () => { desk.lift = !desk.lift; desk.drawn = false; paint(); }; $('[data-controls]').hidden = false; stage.t.sun = .2; }
  if (view === 'places') { const set = (id) => { place = Math.max(0, PLACES.findIndex((p) => p.id === id)); stage.t.yaw = 0; stage.t.sun = PLACES[place].group === 'Rest' ? .66 : .34; root.dataset.sky = skyOf(stage.t.sun); update(); }; set($('[data-place][aria-expanded="true"]')?.dataset.place); addEventListener('place', (e) => set(e.detail)); }
  if (view === 'walk') dock = makeDock(story, { calm, spots: () => spots });
  measure(); update(); stage.jump();
  /* opening: the flat drawing stands up */
  const early = view === 'walk' && scrollY < 60 && !calm; if (early || (view === 'desk' && !calm)) { const flat = view === 'desk' ? null : { cx: 0, cy: 0, cz: .05, r: tall() ? 2.9 : 1.5, az: tall() ? -1.571 : 0, el: 1.29, sx: 0, sy: 0 }; const to = { ...stage.t }; if (flat) Object.assign(stage.v, flat); stage.v.grow = 0; stage.t = { ...stage.v }; stage.pose(true); stage.render(); if (wait) await Promise.race([wait, new Promise((r) => setTimeout(r, 9500))]);
    const k = { ...stage.k }; for (const n of ['cx', 'cy', 'cz', 'r', 'az', 'el', 'sx', 'sy']) stage.k[n] = 1.7; stage.k.grow = 1.15; stage.t = { ...to, grow: 1 }; update(); setTimeout(() => Object.assign(stage.k, k), 2600); }
  M.run = !calm;
  /* on screen or not */
  const io = new IntersectionObserver(([e]) => { stage.setActive(e.isIntersecting && !document.hidden); }, { threshold: 0 }); io.observe(slot); document.addEventListener('visibilitychange', () => stage.setActive(!document.hidden && slot.getBoundingClientRect().bottom > 0));
  stage.setActive(true); stage.wake(); if (view === 'walk') addEventListener('scroll', update, { passive: true });
  let W = innerWidth; addEventListener('resize', () => { fit(); stage.resize(); if (innerWidth !== W || view !== 'walk') { W = innerWidth; } measure(); update(); }); document.fonts?.ready.then(() => { measure(); }); addEventListener('load', measure);
  /* turn it by hand */
  const host = slot.closest('.story, .desk, .finder'); let p = null; host.addEventListener('pointerdown', (e) => { if (e.target.closest('a, button, input, .block, .list, .sun')) return; stage.spin = 0; p = { x: e.clientX, yaw: stage.t.yaw }; if (e.pointerType === 'mouse') e.preventDefault(); });
  addEventListener('pointermove', (e) => { if (!p) return; const lim = view === 'desk' ? 9 : .8; stage.t.yaw = Math.max(-lim, Math.min(lim, p.yaw - (e.clientX - p.x) * .005)); go(); }); addEventListener('pointerup', () => { p = null; }); addEventListener('pointercancel', () => { p = null; });
}
