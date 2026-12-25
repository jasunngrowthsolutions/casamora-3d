// Helpers for the "where the rubber sits" scenes.
import { THREE, roundRect, sheet, box, materials } from './kit.js';
// A rubber cord or lip that follows a rounded frame. `flat` stretches it into a blade.
export function loop(w, h, r, t, m, p, rot, flat = 1) {
  const s = roundRect(w, h, r), pts = s.getSpacedPoints(120).slice(0, -1).map((q) => new THREE.Vector3(q.x, q.y, 0)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .1), 150, t, 10, true); if (flat !== 1) g.scale(1, 1, flat);
  const q = new THREE.Mesh(g, m); q.position.set(...p); if (rot) q.rotation.set(...rot); q.castShadow = q.receiveShadow = true; return q;
}
export const ringPlate = (w, h, r, iw, ih, ir, d, m, p, dx = 0, dy = 0) => { const s = roundRect(w, h, r), i = roundRect(iw, ih, ir), pts = i.getPoints(10).map((q) => new THREE.Vector2(q.x + dx, q.y + dy)).reverse(); s.holes.push(new THREE.Path(pts)); return sheet(s, d, m, p, null, .012); };
export const pane = (w, h, d, p, r = .04) => { const g = box(w, h, d, materials().glass, p, null, r); g.castShadow = false; g.renderOrder = 2; g.userData.live = true; return g; };
// open and close with a pause at each end
export const swing = (t, move = 1.1, wait = .7) => { const T = 2 * (move + wait), c = t % T, e = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }; return c < move + wait ? e(c / move) : 1 - e((c - move - wait) / move); };
export const player = (M, set) => { let t = 0, k = 0; return M.finish({ run: false, busy: false, e: 0, explodeHook(e) { this.e = e; }, still() { set(0); }, action() { this.run = !this.run; }, get casts() { return k; }, tick(dt) { const on = this.run && this.e < .05; if (on || k > .001) { t += dt; k = swing(t); if (!on && k < .01) { k = 0; t = 0; } set(k); } this.busy = on || k > .001; } }); };
