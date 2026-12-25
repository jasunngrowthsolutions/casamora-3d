// Everything here works without 3D: menu, sun dials, gallery, visit builder. The campus is an extra on top.
import { clockText, skyOf, COMPANY } from '../data/site.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const q = new URLSearchParams(location.search).get('3d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const capable = () => {
  if (q === 'off') return false; if (q === 'on') return true;
  if (navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 2)) return false;
  try { const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext(); return !/swiftshader|llvmpipe|software|basic render/i.test(name); } catch { return false; }
};
const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } } };
/* menu */
const menu = $('.menu'), shut = () => { document.body.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = 'Menu'; };
menu.addEventListener('click', () => { const on = document.body.classList.toggle('open'); menu.setAttribute('aria-expanded', on); menu.textContent = on ? 'Close' : 'Menu'; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('open')) { shut(); menu.focus(); } }); $$('nav a').forEach((a) => a.addEventListener('click', shut));
/* the sun: a range input under an arc */
export function setSun(el, sun) { // sun 0..1 across the whole day
  const a = +(el.dataset.from || 0), b = +(el.dataset.to || 100), k = Math.min(1, Math.max(0, (sun * 100 - a) / (b - a))), box = el.closest('.sun'), t = clockText(sun);
  el.value = sun * 100; box.style.setProperty('--k', k); box.style.setProperty('--h', 4 * k * (1 - k)); box.classList.toggle('moon', skyOf(sun) === 'night'); $('[data-clock]', box).textContent = t; el.setAttribute('aria-valuetext', t);
}
$$('[data-sun]').forEach((el) => { if (el.dataset.from) { const v = el.getAttribute('value'); el.min = el.dataset.from; el.max = el.dataset.to; el.value = v; } setSun(el, el.value / 100);
  el.addEventListener('input', () => { setSun(el, el.value / 100); root.dataset.sky = skyOf(el.value / 100); store.set('sun', el.value); el.closest('.sun').classList.add('used'); dispatchEvent(new CustomEvent('sun', { detail: el.value / 100 })); }); });
/* gallery */
const light = $('.light'); if (light) { const all = $$('[data-view-img]'); let at = 0; const show = (i) => { at = (i + all.length) % all.length; const b = all[at], im = $('img', b), name = $('span', b).textContent; $('img', light).src = im.getAttribute('src').replace('-828', '-1440'); $('img', light).alt = name; $('p', light).textContent = `${name}, artist’s impression`; };
  all.forEach((b, i) => b.addEventListener('click', () => { show(i); light.showModal(); })); $('[data-prev]').onclick = () => show(at - 1); $('[data-next]').onclick = () => show(at + 1); $('[data-close]').onclick = () => light.close(); light.addEventListener('close', () => all[at].focus()); light.addEventListener('click', (e) => { if (e.target === light) light.close(); }); light.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); }); }
/* visit builder: a real link click, because window.open is blocked by pop-up blockers */
const send = (url) => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); };
const form = $('#visit'); if (form) {
  const dial = $('[data-sun]', form), kept = +store.get('sun'); if (kept >= 19 && kept <= 75) { setSun(dial, kept / 100); root.dataset.sky = skyOf(kept / 100); }
  const d = new Date(), iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; form.day.min = iso(d); d.setDate(d.getDate() + 1); form.day.value = iso(d);
  const text = () => { const asks = $$('[name=ask]:checked', form).map((x) => x.value), visit = asks.includes('Arrange a private site visit'), day = form.day.value ? new Date(form.day.value + 'T12:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) : 'a day that suits you', others = asks.filter((a) => a !== 'Arrange a private site visit').map((a) => a[0].toLowerCase() + a.slice(1));
    const name = form.name.value.trim(), list = others.length > 1 ? others.slice(0, -1).join(', ') + ' and ' + others.at(-1) : others[0]; return [`Hello Casa Mora${name ? `, this is ${name}` : ''}.`, visit ? `I would like to visit the site on ${day}, around ${clockText(dial.value / 100)}.` : '', list ? `I would ${visit ? 'also ' : ''}like to ${list}.` : '', form.more.value.trim()].filter(Boolean).join(' '); };
  const paint = () => { const t = text(); $('#msg').textContent = t; $('#mail').href = `mailto:${COMPANY.email}?subject=${encodeURIComponent('Casa Mora enquiry')}&body=${encodeURIComponent(t)}`; }; form.addEventListener('input', () => { if (form.name.value.trim()) { $('#name-e').textContent = ''; form.name.removeAttribute('aria-invalid'); } paint(); }); paint();
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!form.name.value.trim()) { $('#name-e').textContent = 'Please add your name so we know who is coming.'; form.name.setAttribute('aria-invalid', 'true'); form.name.focus(); return; } send(`https://wa.me/${COMPANY.wa}?text=${encodeURIComponent(text())}`); });
}
/* amenities list works as a plain accordion; the campus listens for the same event */
const places = $$('[data-place]'); if (places.length) { root.classList.add('js'); const pick = (id, move) => { places.forEach((b) => { const on = b.dataset.place === id; b.setAttribute('aria-expanded', on); b.closest('li').classList.toggle('on', on); }); dispatchEvent(new CustomEvent('place', { detail: id })); if (move) $(`[data-place="${id}"]`).scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); };
  places.forEach((b) => b.addEventListener('click', () => { const y = b.getBoundingClientRect().top; pick(b.dataset.place); scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' }); })); // the row you tapped stays under your thumb
  const first = location.hash.slice(1), has = places.some((b) => b.dataset.place === first); pick(has ? first : places[0].dataset.place, has); addEventListener('hashchange', () => pick(location.hash.slice(1), true)); }
/* 3D, with the drawing as its loading screen */
const loader = $('.loader'), slot = $('.slot'); let shown = 0, real = 0, done = false;
const close = () => { if (done) return; done = true; root.classList.remove('boot'); store.set('seen', 1); if (loader) { loader.classList.add('gone'); setTimeout(() => loader.remove(), 700); } dispatchEvent(new Event('opened')); };
if (slot && capable()) {
  root.classList.add('will3d'); const draw = loader && !calm && !store.get('seen') && scrollY < 80 && !location.hash;
  if (draw) { root.classList.add('boot'); loader.hidden = false; const ps = $$('path', loader), num = $('[data-done]', loader); $('[data-skip]', loader).onclick = close; let last = performance.now(); const t0 = last;
    const step = (now) => { if (done) return; shown = Math.min(real, shown + (now - last) / 1500); last = now; const n = shown * (ps.length + 6); ps.forEach((p, i) => p.style.setProperty('--d', Math.min(1, Math.max(0, (n - i) / 6)))); num.textContent = Math.round(shown * 100); if (shown >= 1 || now - t0 > 9000) return close(); requestAnimationFrame(step); }; requestAnimationFrame(step); }
  const go = () => import('./scenes.js').then((m) => { real = .45; return m.start(slot, { forced: q === 'on', calm, setSun, progress: (p) => { real = p; }, wait: draw ? new Promise((r) => addEventListener('opened', r, { once: true })) : null }); }).then(() => { real = 1; }).catch((e) => { console.warn('3D view unavailable', e); root.classList.remove('will3d'); close(); });
  real = .15; if (draw || document.readyState === 'complete') go(); else addEventListener('load', go);
}
/* header gets a ground once the walk is over */
const story = $('.story'), top = $('.top'); if (story) { const f = () => { const past = scrollY > innerHeight * .25; top.classList.toggle('solid', past); }; addEventListener('scroll', f, { passive: true }); f(); }
