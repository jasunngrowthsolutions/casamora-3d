// Shared modelling kit: materials and primitives. All geometry is original and procedural.
import * as THREE from './lite.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export { THREE };
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- materials ---------- */
function brushed() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#8c8c8c'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) {
    const v = 110 + hash(i) * 70 | 0;
    x.fillStyle = `rgba(${v},${v},${v},.35)`;
    x.fillRect(hash(i + .3) * 256 - 60, hash(i + .7) * 256, 50 + hash(i + .1) * 180, 1);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
let cache;
export function materials() {
  if (cache) return cache;
  const map = brushed();
  const std = (name, o) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
  cache = {
    steel: std('steel', { color: 0xd3d8db, metalness: 1, roughness: .55, roughnessMap: map }),
    polished: std('polished', { color: 0xe4e8ea, metalness: 1, roughness: .14 }),
    dark: std('dark', { color: 0x2a3138, metalness: .5, roughness: .45 }),
    rubber: std('rubber', { color: 0x1a1d20, metalness: 0, roughness: .5 }),
    white: std('white', { color: 0xf3f5f5, metalness: 0, roughness: .42 }),
    navy: std('navy', { color: 0x14324a, metalness: .1, roughness: .4 }),
    blue: std('blue', { color: 0x1477b8, metalness: .1, roughness: .38 }),
    red: std('red', { color: 0xc92f22, metalness: 0, roughness: .42 }),
    concrete: std('concrete', { color: 0xaaa79e, metalness: 0, roughness: .95 }),
    asphalt: std('asphalt', { color: 0x3a3d40, metalness: 0, roughness: 1 }),
    glass: std('glass', { color: 0xcfeaf5, metalness: 0, roughness: .06, transparent: true, opacity: .38, depthWrite: false }),
    cell: std('cell', { color: 0x12305a, metalness: .4, roughness: .22 }),
    warm: new THREE.MeshBasicMaterial({ color: 0xff7a2a }),
  };
  return cache;
}

// Bare metal picks up a little of the section colour, as it would on a painted floor.
const metals = { steel: 0xd3d8db, polished: 0xe4e8ea };
export const tint = (field) => { const m = materials(), f = new THREE.Color(field); Object.entries(metals).forEach(([k, c]) => m[k].color.set(c).lerp(f, .13)); };

/* ---------- custom shaders ---------- */
export const clock = { value: 0 };
export const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

// Soft light spilling on the floor: one additive quad instead of a real light.
export function glow(color) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ color, map: new THREE.CanvasTexture(c), transparent: true, opacity: .55, depthWrite: false });
}

/* ---------- primitives ---------- */
const place = (mesh, p = [0, 0, 0], r) => { mesh.position.set(...p); if (r) mesh.rotation.set(...r); mesh.castShadow = mesh.receiveShadow = true; return mesh; };
// Every bevelled box is the same small mesh with its corners moved, so a machine with 150 of them builds in no time.
let cube;
const bevelBox = (w, h, d, r) => {
  if (!cube) { const g = new RoundedBoxGeometry(1, 1, 1, 1, .25), q = g.index ? g.toNonIndexed() : g; cube = { s: q.attributes.position.array.map(Math.sign), n: q.attributes.normal.array, uv: q.attributes.uv.array }; }
  const half = [w / 2 - r, h / 2 - r, d / 2 - r], pos = new Float32Array(cube.s.length); for (let i = 0; i < pos.length; i++) pos[i] = cube.s[i] * half[i % 3] + cube.n[i] * r;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(cube.n.slice(), 3)); g.setAttribute('uv', new THREE.BufferAttribute(cube.uv.slice(), 2)); return g;
};
export const box = (w, h, d, m, p, r, bev = .014) => place(new THREE.Mesh(bevelBox(w, h, d, Math.min(bev, w / 2.1, h / 2.1, d / 2.1)), m), p, r);
export const cyl = (r, h, m, p, rot, o = {}) => {
  const b = Math.min(o.bevel ?? .012, h / 3, r / 3), t = o.top ?? r;
  if (o.open) return place(new THREE.Mesh(new THREE.CylinderGeometry(t, r, h, sides(o.seg || 48), 1, true), m), p, rot);
  return lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [t, h / 2 - b], [t - b, h / 2], [0, h / 2]], m, p, rot, o.seg || 48, true);
};
// Lathe with hard edges: every profile segment owns its vertices, so bevels stay crisp.
// Rounds need fewer sides than they are asked for: 30% less is not visible on a phone or a laptop.
const sides = (n) => (n <= 14 ? n : Math.max(14, Math.round(n * .68)));
export const lathe = (pts, m, p, rot, seg = 56, hard = false) => {
  let g; seg = sides(seg);
  if (hard) {
    g = mergeGeometries(pts.slice(1).map((q, i) => new THREE.LatheGeometry([new THREE.Vector2(...pts[i]), new THREE.Vector2(...q)], seg)));
  } else g = new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), seg);
  return place(new THREE.Mesh(g, m), p, rot);
};
// A vessel with wall thickness, open at the top.
export const vessel = (r, h, wall, m, p, rot, o = {}) => lathe([[0, 0], [r, 0], [r, h], [r + (o.lip || 0), h], [r + (o.lip || 0), h + .02], [r - wall, h + .02], [r - wall, wall], [0, wall]], m, p, rot, 64, true);
export const pipe = (r, h, wall, m, p, rot, seg = 48) => lathe([[r - wall, -h / 2], [r, -h / 2], [r, h / 2], [r - wall, h / 2], [r - wall, -h / 2]], m, p, rot, seg, true);
export const tube = (pts, r, m, closed = false, seg = 64) => place(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), closed, 'catmullrom', .15), Math.min(seg, 36), r, 8, closed), m));
class Helix extends THREE.Curve { constructor(r, h, n) { super(); Object.assign(this, { r, h, n }); } getPoint(t, o = new THREE.Vector3()) { const a = t * this.n * TAU; return o.set(Math.cos(a) * this.r, t * this.h, Math.sin(a) * this.r); } getPointAt(t, o) { return this.getPoint(t, o); } getTangentAt(t, o) { return this.getTangent(t, o); } }
export const spring = (r, h, turns, wire, m, p) => {
  return place(new THREE.Mesh(new THREE.TubeGeometry(new Helix(r, h, turns), turns * 11, wire, 5), m), p);
};
export const sheet = (shape, depth, m, p, rot, bevel = .006) => place(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 24 }), m), p, rot);
export const bolts = (list, m, r = .022, h = .02) => list.map(([p, rot]) => cyl(r, h, m, p, rot, { seg: 6, bevel: .004 }));
export const caster = (x, z, m, y = .1) => [cyl(.075, .05, m.rubber, [x, .075, z], [0, 0, Math.PI / 2], { seg: 24 }), box(.07, .06, .09, m.polished, [x, .155, z]), cyl(.02, y, m.polished, [x, .16 + y / 2, z], null, { seg: 12 })];
export const roundRect = (w, h, r) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};
export const hole = (shape, x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); shape.holes.push(h); return shape; };

// Collapse a part's static meshes to one draw call per material.
export function bake(group) {
  const by = new Map(), rest = [];
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert();
  group.traverse((o) => { if (o.isMesh && !o.userData.live && !o.isInstancedMesh) { let q = o, live = false; while (q && q !== group) { if (q.userData.live) live = true; q = q.parent; } if (!live) rest.push(o); } });
  rest.forEach((o) => {
    let g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (g.index) g = g.toNonIndexed();
    Object.keys(g.attributes).forEach((a) => { if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); });
    if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); o.removeFromParent(); o.geometry.dispose();
  });
  by.forEach((gs, m) => { const mesh = new THREE.Mesh(mergeGeometries(gs), m); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); });
  return group;
}

/* ---------- machine scaffold ---------- */
export function machine(frame) {
  const root = new THREE.Group(), parts = {};
  return {
    root, parts, frame,
    part(id, explode, anchor, ...objs) {
      const g = new THREE.Group(); g.name = id; objs.flat(3).forEach((o) => o && g.add(o)); root.add(g);
      parts[id] = { g, explode, anchor: new THREE.Vector3(...anchor) }; return g;
    },
    finish(extra) { Object.values(parts).forEach((p) => bake(p.g)); return Object.assign(this, extra); },
    // parts leave one after another; `fly` throws them further apart for the opening
    setExplode(e, fly = 1) {
      const all = Object.values(parts), n = all.length;
      all.forEach((p, i) => { const k = ease(clamp(e * 1.45 - (i / n) * .45)) * fly; p.g.position.set(p.explode[0] * k, p.explode[1] * k, p.explode[2] * k); });
    },
  };
}
export const live = (o) => { o.userData.live = true; return o; };

