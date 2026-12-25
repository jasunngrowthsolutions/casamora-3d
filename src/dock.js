// The walk's guide: one docked sheet whose content changes with the stop. It never drives the camera, only the scroll position.
import { WALK, clockText } from '../data/site.js';
import { EDGE, LOTS, PARKS, RING, MEDIANS } from '../data/plan.js';
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const box = ([a, b, c, d]) => `M${a} ${b}H${c}V${d}H${a}Z`;
export function makeDock(story, { calm, spots }) {
  const track = el('div', 'dock-track'), hold = el('div', 'dock-hold'), dock = el('section', 'dock'), blocks = [...story.querySelectorAll('.ch .block')], homes = blocks.map((b) => b.parentElement);
  dock.setAttribute('aria-label', 'Walk through the campus');
  const head = el('div', 'dock-head', `<p><b></b><span></span></p><svg viewBox="50 10 1965 1135" aria-hidden="true"><path class="lots" d="${LOTS.map(box).join('')}"/><path class="green" d="${Object.values(PARKS).slice(0, 3).map(box).join('')}"/><path d="M${EDGE.map((p) => p.join(' ')).join('L')}Z"/><path d="M100 25V760${MEDIANS.map(([a, b]) => `M${a} 437H${b}`).join('')}"/><circle cx="${RING[0]}" cy="${RING[1]}" r="60"/><g class="you"><path d="M0 0L-150 -330A362 362 0 0 1 150 -330Z"/><circle r="66"/></g></svg>`);
  const views = el('div', 'dock-views'), foot = el('div', 'dock-foot'), back = el('button', '', 'Back'), next = el('button', 'go', 'Next'), stops = el('ol');
  back.type = next.type = 'button'; WALK.forEach((w, i) => { const li = el('li'), b = el('button'); b.type = 'button'; b.setAttribute('aria-label', `${w.stop}, stop ${i + 1} of ${WALK.length}`); b.onclick = () => jump(i + 1); li.append(b); stops.append(li); });
  foot.append(back, stops, next); blocks.forEach((b) => views.append(b)); dock.append(head, views, foot); hold.append(dock); track.append(hold); story.append(track);
  const clock = head.querySelector('b'), no = head.querySelector('span'), you = head.querySelector('.you'); let at = 0, focus = null, text = '';
  const jump = (i, from) => { i = Math.max(0, Math.min(WALK.length, i)); focus = from || null; scrollTo({ top: i ? spots()[i] : 0, behavior: calm ? 'instant' : 'smooth' }); };
  back.onclick = () => jump(at - 1, back); next.onclick = () => jump(at + 1, next);
  const size = () => { const b = blocks[Math.max(0, at - 1)]; views.style.height = b.offsetHeight + 'px'; };
  const ro = new ResizeObserver(size); blocks.forEach((b) => ro.observe(b));
  const set = (i) => { const fwd = i >= at; at = i; dock.classList.toggle('on', i > 0); dock.inert = !i; const w = WALK[Math.max(0, i - 1)]; dock.dataset.way = fwd ? 'on' : 'back';
    blocks.forEach((b, k) => { const here = k === i - 1; b.classList.toggle('here', here); b.inert = !here; }); [...stops.children].forEach((li, k) => { li.classList.toggle('past', k < i); if (k === i - 1) li.firstChild.setAttribute('aria-current', 'step'); else li.firstChild.removeAttribute('aria-current'); });
    no.textContent = w.plan ? `No. ${w.plan} on the plan` : w.stop; next.disabled = i === WALK.length; next.textContent = 'Next'; back.setAttribute('aria-label', i > 1 ? `Back to ${WALK[i - 2].stop}` : 'Back to the start'); next.setAttribute('aria-label', i < WALK.length ? `Next, ${WALK[i].stop}` : 'Last stop'); if (next.disabled && focus === next) back.focus({ preventScroll: true }); size(); };
  // where the camera looks and from which side, on the little plan
  const follow = (s, sun) => { const t = clockText(sun); if (t !== text) clock.textContent = text = t; const wide = s.r > (innerWidth < 900 ? 1.1 : .7); you.classList.toggle('all', wide); you.setAttribute('transform', `translate(${(s.cx * 400 + 1123).toFixed(0)} ${(s.cz * 400 + 560).toFixed(0)}) rotate(${(-s.az * 57.3).toFixed(1)})`); };
  // swipe the sheet on a phone
  let p = null; dock.addEventListener('touchstart', (e) => { p = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true }); dock.addEventListener('touchend', (e) => { if (!p) return; const x = e.changedTouches[0].clientX - p[0], y = e.changedTouches[0].clientY - p[1]; p = null; if (Math.abs(x) > 46 && Math.abs(x) > Math.abs(y) * 1.6) jump(at + (x < 0 ? 1 : -1)); }, { passive: true });
  set(0); return { set, follow, size, remove() { ro.disconnect(); blocks.forEach((b, k) => { b.inert = false; b.classList.remove('here'); homes[k].append(b); }); track.remove(); } };
}
