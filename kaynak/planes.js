import * as THREE from 'three';
import { Kit, ink, inked } from './ink.js';
import { V, clamp, damp, TAU, rnd, G } from './core.js';

const C = { ink: 0x2B2430, ivory: 0xFFF1D1, yellow: 0xFFBF20, red: 0xEF3618, dred: 0xB02412, steel: 0x858891, dsteel: 0x55555F, brass: 0xD09A35, turq: 0x22B8AC, dturq: 0x13807E, leather: 0x7A4524, dleather: 0x4F2C1B, skin: 0x6FA63A, dskin: 0x4C7B2B, glow: 0xFFC860, black: 0x1E1922 };
const HP = Math.PI / 2;

// ---------- orc aviator ----------
let orcGeo;
function orc() {
  if (orcGeo) return orcGeo;
  const b = new Kit();
  b.loft([[-.36, .42, .3, -.1], [-.1, .56, .46, 0], [.22, .5, .42, 0], [.36, .34, .3, 0]], 10, C.leather, { r: [HP, 0, 0], p: [0, -.42, .02], s: [1.1, .9, 1] });
  b.tor(.36, .13, C.ivory, { p: [0, .02, .02], r: [HP, 0, 0], s: [1.15, 1, 1] }, 6, 12);
  for (const s of [-1, 1]) {
    b.sph(.3, s < 0 ? C.steel : C.brass, { p: [s * .62, -.18, .02], s: [1, .72, 1.05] }); b.sph(.07, C.ink, { p: [s * .62, .04, .02] }); b.tor(.27, .04, C.ink, { p: [s * .62, -.22, .02], r: [HP, 0, 0] }, 5, 10);
    b.strut([s * .62, -.3, -.02], [s * .55, -.62, -.42], .15, C.dskin, 7); b.strut([s * .55, -.62, -.42], [s * .16, -.52, -.78], .13, C.skin, 7);
    b.cyl(.15, .17, .2, 7, C.dleather, { p: [s * .36, -.57, -.6], r: [HP, 0, s * .9] }); b.sph(.13, C.dleather, { p: [s * .13, -.5, -.82] });
    b.strut([s * .34, .02, -.34], [s * -.05, -.62, -.42], .055, C.dleather, 4);
  }
  b.sph(.09, C.brass, { p: [0, -.36, -.47] }); b.cyl(.04, .04, .5, 6, C.ink, { p: [0, -.62, -.84], r: [.3, 0, 0] });
  const h = new Kit();
  h.sph(.42, C.skin, { s: [1, 1.02, 1.02] }, 2); h.sph(.34, C.skin, { p: [0, -.25, -.15], s: [1.2, .74, 1.08] }, 2); h.sph(.1, C.dskin, { p: [0, -.06, -.47], s: [1.5, .85, .9] });
  for (const s of [-1, 1]) {
    h.slab([[0, .13], [.5, .2], [.34, .02], [.04, -.13]], .08, C.skin, { p: [s * .38, .02, .02], s: [s, 1, 1], r: [0, s * -.35, 0] }); h.slab([[.05, .06], [.36, .14], [.06, -.05]], .09, C.dskin, { p: [s * .39, .02, .015], s: [s, 1, 1], r: [0, s * -.35, 0] });
    h.box(.27, .09, .12, C.dskin, { p: [s * .18, .31, -.38], r: [0, 0, s * .3] });
    h.tor(.175, .055, C.brass, { p: [s * .185, .11, -.41], r: [0, s * -.16, 0] }, 6, 14); h.cyl(.165, .165, .03, 14, C.ivory, { p: [s * .185, .11, -.405], r: [HP, 0, s * .16], e: .55 });
    h.cyl(0.001, .075, .3, 6, C.ivory, { p: [s * .215, -.17, -.47], r: [-.12, 0, s * -.12], e: .3 }); h.tor(.07, .022, C.dskin, { p: [s * .215, -.29, -.46], r: [HP, 0, 0] }, 4, 8);
    h.box(.09, .4, .26, C.leather, { p: [s * .415, -.1, .1], r: [0, 0, s * .06] }); h.sph(.05, C.brass, { p: [s * .47, -.06, .04] });
  }
  h.box(.09, .05, .05, C.brass, { p: [0, .11, -.46] });
  h.tor(.2, .035, C.black, { p: [0, -.13, -.475], r: [.25, 0, Math.PI], s: [1, .85, 1] }, 5, 10, Math.PI);
  for (let i = -2; i <= 2; i++) h.box(.055, .07, .04, C.ivory, { p: [i * .066, -.285 + Math.abs(i) * .02, -.5], e: .3 });
  h.sph(.455, C.leather, { p: [0, .09, .07], s: [1, .98, .98] }, 2); h.tor(.45, .045, C.dleather, { p: [0, .13, .01], r: [HP - .1, 0, 0] }, 5, 18);
  h.tor(.44, .035, C.dleather, { p: [0, .06, .09], r: [0, HP, 0] }, 5, 18); h.box(.12, .16, .06, C.brass, { p: [0, .14, .47] }); h.sph(.06, C.brass, { p: [0, .55, .08] });
  const pu = new Kit(); for (const s of [-1, 1]) { pu.cyl(.07, .07, .02, 10, C.red, { p: [s * .185 - s * .035, .1, -.432], r: [HP, 0, 0], e: .7 }); pu.cyl(.038, .038, .024, 8, C.black, { p: [s * .185 - s * .035, .1, -.434], r: [HP, 0, 0] }); }
  const li = new Kit(); for (const s of [-1, 1]) li.box(.31, .2, .03, C.skin, { p: [s * .185, .11, -.442], r: [0, 0, s * .16] });
  const sc = new Kit(); sc.slab([[-.13, 0], [.13, 0], [.17, -.8], [-.1, -.8]], .05, C.turq, { r: [-HP, 0, 0] }); sc.slab([[-.12, -.5], [.14, -.5], [.155, -.62], [-.11, -.62]], .07, C.ivory, { r: [-HP, 0, 0] });
  return (orcGeo = { body: b.build(), head: h.build(), pup: pu.build(), lid: li.build(), scarf: sc.build() });
}
export class Orc {
  constructor(mat) {
    const g = orc(); this.g = new THREE.Group(); this.head = new THREE.Group(); this.head.position.set(0, .4, 0);
    this.body = inked(g.body, mat, 2); this.g.add(this.body, this.head); this.head.add(inked(g.head, mat, 2.2)); this.pup = new THREE.Mesh(g.pup, mat); this.lid = new THREE.Mesh(g.lid, mat); this.head.add(this.pup, this.lid);
    this.sc = [0, 1, 2].map(i => { const m = inked(g.scarf, mat, 1.8); m.scale.set(1 - i * .1, 1, .95); return m; }); this.sc[0].position.set(.12, .1, .36); this.g.add(this.sc[0]); this.sc[0].add(this.sc[1]); this.sc[1].add(this.sc[2]); this.sc[1].position.z = this.sc[2].position.z = .76;
    this.bt = 2; this.lx = 0; this.ly = 0;
  }
  update(dt, sx = 0, sy = 0, wind = 1, grin = 0) {
    this.lx = damp(this.lx, sx, 6, dt); this.ly = damp(this.ly, sy, 6, dt);
    this.head.rotation.set(this.ly * .3 + grin * Math.sin(G.t * 9) * .03, -this.lx * .55, -this.lx * .18); this.pup.position.set(this.lx * .05, this.ly * .04, 0);
    this.body.rotation.z = -this.lx * .08;
    this.bt -= dt; if (this.bt < -.12) this.bt = rnd(1.4, 4.5); this.lid.visible = true; const o = this.bt < 0 ? 0 : 1; this.lid.scale.y = o ? .42 : 1.5; this.lid.position.y = o ? .14 : -.055;
    const t = G.t * (7 + wind * 5); this.sc.forEach((m, i) => { m.rotation.x = Math.sin(t - i * 1.1) * .16 * (1 + i * .5) - .04; m.rotation.y = Math.sin(t * .7 - i) * .14 - this.lx * .15; });
  }
}
function bust(k, p, s = 1, cap = C.leather) { // merged low-cost pilot for enemy aircraft
  k.push(p, [0, 0, 0], s); k.sph(.5, C.dleather, { p: [0, -.35, 0], s: [1.2, .8, .9] }); k.sph(.4, C.skin, {}); k.sph(.32, C.skin, { p: [0, -.22, -.14], s: [1.2, .75, 1] }); k.sph(.43, cap, { p: [0, .09, .08] });
  for (const x of [-1, 1]) { k.tor(.16, .05, C.brass, { p: [x * .18, .08, -.38] }, 5, 10); k.cyl(.15, .15, .03, 9, C.yellow, { p: [x * .18, .08, -.38], r: [HP, 0, 0], e: 1 }); k.cyl(0.001, .07, .26, 5, C.ivory, { p: [x * .2, -.16, -.42] }); k.slab([[0, .1], [.42, .16], [.04, -.1]], .08, C.skin, { p: [x * .36, 0, 0], s: [x, 1, 1] }); }
  k.pop();
}

// shark grin painted on a loft. rf(z) -> [rx, ry, oy]
function shark(k, rf, z0, z1, ac = -.12, open = .62, eye = true) {
  const at = (z, a, off) => { const r = rf(z); return [Math.cos(a) * (r[0] + off), r[2] + Math.sin(a) * (r[1] + off), z]; };
  const tri = (a, b, c, col, e = 0) => { const g = new THREE.BufferGeometry(), A = V(...a), B = V(...b), D = V(...c), n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(), mid = A.clone().add(B).add(D); const f = n.x * mid.x + n.y * mid.y < 0; const L = f ? [A, D, B] : [A, B, D]; if (f) n.negate(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(v => [v.x, v.y, v.z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z], 3)); k.add(g, col, { e }); };
  for (const s of [0, 1]) {
    const A = a => (s ? Math.PI - a : a), N = 9, hz = t => open * (1 - t ** 1.7), cz = t => ac + t * .28, zz = t => z0 + (z1 - z0) * t;
    for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N;
      for (const [w, off, col] of [[1.18, .02, C.black], [.98, .035, 0xA3160C]]) { const p = [at(zz(t0), A(cz(t0) - hz(t0) * w - (w > 1 ? .05 : 0)), off), at(zz(t0), A(cz(t0) + hz(t0) * w + (w > 1 ? .05 : 0)), off), at(zz(t1), A(cz(t1) - hz(t1) * w - (w > 1 ? .05 : 0)), off), at(zz(t1), A(cz(t1) + hz(t1) * w + (w > 1 ? .05 : 0)), off)]; tri(p[0], p[1], p[2], col); tri(p[1], p[3], p[2], col); }
      if (i < N - 1) for (const d of [-1, 1]) { const e = t => A(cz(t) + d * hz(t) * .98), tm = (t0 + t1) / 2; tri(at(zz(t0), e(t0), .05), at(zz(t1), e(t1), .05), at(zz(tm), A(cz(tm) + d * hz(tm) * .34), .06), C.ivory, .35); } }
    if (eye) { const ez = z0 + (z1 - z0) * .5, ea = A(ac + open + .42), c = at(ez, ea, .045), ring = (r, off, col, em, sq = 1) => { for (let j = 0; j < 12; j++) { const q = u => at(ez + Math.cos(u) * r * 1.3, ea + (s ? -1 : 1) * Math.sin(u) * r * sq / rf(ez)[0], off); tri(at(ez, ea, off), q(j / 12 * TAU), q((j + 1) / 12 * TAU), col, em); } }; ring(.34, .035, C.black, 0, .8); ring(.27, .05, C.ivory, .4, .75); ring(.12, .065, C.red, .5); ring(.055, .075, C.black, 0); }
  }
}
const rfOf = rings => z => { for (let i = 0; i < rings.length - 1; i++) { const a = rings[i], b = rings[i + 1]; if (z <= b[0]) { const t = clamp((z - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * t]; } } const l = rings[rings.length - 1]; return [l[1], l[2], l[3] || 0]; };

function propGeo(r, n, col, tip, spin = .42) {
  const k = new Kit(); k.loft([[-.75, .02, .02], [-.6, spin * .5, spin * .5], [-.2, spin * .92, spin * .92], [.1, spin, spin]], 10, (i) => (i ? col : tip));
  for (let i = 0; i < n; i++) { const a = i / n * TAU; k.push([0, 0, -.05], [0, 0, a]); k.slab([[-.1, .2], [.13, .2], [.24, r * .6], [.14, r * .84], [-.12, r * .84], [-.2, r * .5]], .07, C.dleather, { r: [0, .45, 0] }); k.slab([[-.12, r * .84], [.14, r * .84], [.05, r], [-.05, r]], .075, tip, { r: [0, .45, 0] }); k.pop(); }
  return k.build();
}
const wing = (k, pts, t, col, o) => k.slab(pts, t, col, { r: [HP, 0, 0], ...o });
const discGeo = new THREE.CircleGeometry(1, 28); { const n = discGeo.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) { c[i * 4] = 1; c[i * 4 + 1] = .92; c[i * 4 + 2] = .75; c[i * 4 + 3] = .5; } discGeo.setAttribute('aCol', new THREE.BufferAttribute(c, 4)); }

const defs = {};
export function planeDef(kind) { return defs[kind] || (defs[kind] = BUILD[kind]()); }
const part = (k, pos = [0, 0, 0]) => ({ geo: k.build(), pos });

const BUILD = {
  // ================= RED JACKAL =================
  jackal() {
    const P = {}, rings = [[-2.3, 1.14, 1.14], [-1, 1.12, 1.18, .02], [.5, .98, 1.08, .05], [1.6, .82, .94, .1], [2.5, .66, .78, .17]];
    let k = new Kit();
    k.loft(rings, 14, (i, j) => (i === 3 ? C.ivory : j >= 9 && j <= 11 ? 0xD9C9A2 : C.red));
    k.tor(.72, .13, C.dleather, { p: [0, 1.0, .12], r: [HP - .06, 0, 0], s: [.86, 1.28, 1] }, 6, 16); k.cyl(.62, .62, .1, 12, C.black, { p: [0, .98, .12], s: [.9, 1, 1.3] });
    k.slab([[-.62, 0], [.62, 0], [.4, .52], [-.4, .52]], .06, 0x9FE0DA, { p: [0, 1.02, -.86], r: [.45, 0, 0], e: .25 }); for (const s of [-1, 1]) k.strut([s * .62, 1.02, -.86], [s * .4, 1.5, -.64], .05, C.brass); k.strut([-.42, 1.5, -.64], [.42, 1.5, -.64], .05, C.brass);
    k.loft([[.95, .5, .5, .95], [1.6, .42, .42, .82], [2.5, .2, .2, .7]], 8, C.dred); // headrest fairing
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) k.cyl(.13, .16, .7, 7, i === 2 ? C.brass : C.dsteel, { p: [s * 1.16, .22 - i * .3, -1.85 + i * .12], r: [HP - .2, 0, s * -.35] }); k.box(.08, .55, 1.0, C.steel, { p: [s * 1.02, .1, .2], r: [0, s * .06, s * -.12] }); k.box(.09, .3, .5, C.yellow, { p: [s * .98, -.35, .9], r: [0, s * .1, 0] }); }
    k.box(.5, .32, 1.7, C.dsteel, { p: [0, -1.12, -.5] }); k.cyl(.3, .3, 1.5, 8, C.brass, { p: [0, -1.36, .2], r: [HP, 0, 0] });
    P.fus = part(k);
    // cowl with the grin
    const cr = [[-4.15, .92, .92], [-3.95, 1.16, 1.16], [-3.2, 1.24, 1.24], [-2.3, 1.18, 1.18]]; k = new Kit(); k.loft(cr, 16, (i, j) => (i === 0 ? C.yellow : j > 9 && j < 15 ? C.ivory : C.red)); k.cyl(.9, .9, .1, 14, C.black, { p: [0, 0, -4.12], r: [HP, 0, 0] });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.box(.24, .5, .2, C.steel, { p: [Math.sin(a) * .56, Math.cos(a) * .56, -4.16], r: [0, 0, -a] }); }
    shark(k, rfOf(cr), -3.98, -2.35); k.box(.5, .24, .9, C.dred, { p: [0, 1.22, -2.95] }); k.box(.36, .12, .06, C.black, { p: [0, 1.24, -3.42] });
    P.eng = part(k);
    for (const s of [1, -1]) {
      k = new Kit(); k.push([0, 0, 0], [0, 0, 0], [s, 1, 1]);
      wing(k, [[-.3, -1.5], [2.2, -1.45], [4.5, -.95], [5.3, -.35], [5.35, .25], [4.6, .66], [3.6, .74], [-.3, 1.28]], .3, C.red); wing(k, [[3.0, -1.32], [3.75, -1.15], [3.75, .78], [3.0, .84]], .33, C.ivory); wing(k, [[-.3, -1.58], [2.2, -1.54], [2.2, -1.2], [-.3, -1.2]], .34, C.dsteel);
      k.cyl(.52, .52, .345, 12, C.black, { p: [4.35, 0, -.2] }); k.cyl(.42, .42, .36, 12, C.yellow, { p: [4.35, 0, -.2] }); k.slab([[-.3, -.2], [0, .32], [.3, -.2], [0, -.05]], .37, C.black, { p: [4.35, 0, -.2], r: [HP, 0, 0] });
      k.box(1.1, .1, .8, C.steel, { p: [1.6, .16, .1], r: [0, .12, 0] }); k.box(.5, .11, .5, C.brass, { p: [2.5, .15, -.65], r: [0, -.2, 0] });
      k.cyl(.17, .17, 1.5, 8, C.dsteel, { p: [1.35, -.02, -2.1], r: [HP, 0, 0] }); for (let i = 0; i < 4; i++) k.tor(.18, .035, C.black, { p: [1.35, -.02, -2.65 + i * .26] }, 4, 8); k.cyl(.09, .09, .7, 7, C.black, { p: [1.35, -.02, -3.1], r: [HP, 0, 0] }); k.tor(.12, .05, C.brass, { p: [1.35, -.02, -3.42] }, 5, 8); k.box(.55, .4, .9, C.dred, { p: [1.35, .06, -1.15] });
      k.strut([.2, -1.0, -.4], [2.4, -.12, -.4], .08, C.dsteel); k.cyl(.26, .22, 1.7, 8, C.yellow, { p: [2.7, -.42, -.1], r: [HP, 0, 0] }); k.strut([2.7, -.4, -.1], [2.7, 0, -.1], .09, C.dsteel);
      k.pop(); P[s > 0 ? 'wingR' : 'wingL'] = part(k, [s * .95, -.18, -.15]);
      k = new Kit(); wing(k, [[-.9, 0], [.9, -.03], [.85, .5], [-.9, .55]], .16, C.dred); P[s > 0 ? 'ailR' : 'ailL'] = { ...part(k, [s * 3.75, 0, .66]), of: s > 0 ? 'wingR' : 'wingL' };
    }
    k = new Kit(); k.loft([[0, .66, .78], [1.2, .42, .56, .1], [2.5, .16, .28, .22]], 12, (i, j) => (j >= 8 && j <= 10 ? 0xD9C9A2 : C.red));
    for (const s of [-1, 1]) wing(k, [[0, .85], [s * 1.9, 1.35], [s * 2.0, 1.85], [0, 1.95]], .16, C.red, { p: [0, .16, 0] }); k.slab([[.7, .4], [1.55, 1.95], [2.05, 2.0], [2.15, .3]], .16, C.red, { r: [0, -HP, 0] }); k.slab([[1.2, 1.32], [1.38, 1.65], [2.08, 1.65], [2.1, 1.32]], .19, C.ivory, { r: [0, -HP, 0] });
    P.tail = part(k, [0, .17, 2.5]);
    k = new Kit(); wing(k, [[-1.95, 0], [1.95, 0], [1.8, .5], [.2, .62], [-.2, .62], [-1.8, .5]], .12, C.dred); P.elev = { ...part(k, [0, .16, 1.92]), of: 'tail' };
    k = new Kit(); k.slab([[0, .32], [0, 1.95], [.5, 1.7], [.6, .35]], .12, C.dred, { r: [0, -HP, 0] }); P.rud = { ...part(k, [0, 0, 2.1]), of: 'tail' };
    return { P, props: [{ pos: [0, 0, -4.2], r: 2.05, n: 3, col: C.yellow, tip: C.red }], pilot: [0, 1.35, .15], cam: [0, 0, 0], barrels: [[2.3, -.2, -3.7], [-2.3, -.2, -3.7]], exhaust: [[1.3, -.1, -1.4], [-1.3, -.1, -1.4]], tips: [[6.2, -.18, -.2], [-6.2, -.18, -.2]], sp: [0, -1.1, -2], r: 6.4,
      zones: [['fus', 0, 0, 0, 1.6], ['eng', 0, 0, -3, 1.6], ['tail', 0, .5, 3.9, 1.6], ['wingR', 3, -.2, -.3, 1.7], ['wingL', -3, -.2, -.3, 1.7], ['wingR', 5, -.2, -.2, 1.3], ['wingL', -5, -.2, -.2, 1.3]] };
  },
  // ================= YELLOWJACKET (pusher, twin boom) =================
  yellow() {
    const P = {}, rings = [[-3.9, .34, .34, -.12], [-3.2, .62, .6, -.06], [-1.8, .86, .86, 0], [-.2, .92, 1.0, .05], [1.2, .86, .92, .1], [2.0, .7, .74, .1]];
    let k = new Kit();
    k.loft(rings, 12, (i, j) => (i === 1 || i === 3 ? C.black : j >= 7 && j <= 10 ? C.ivory : C.yellow));
    shark(k, rfOf(rings), -3.65, -2.1, -.05, .5, true);
    k.tor(.62, .12, C.dleather, { p: [0, .92, -.55], r: [HP - .05, 0, 0], s: [.86, 1.25, 1] }, 6, 14); k.cyl(.54, .54, .1, 12, C.black, { p: [0, .9, -.55], s: [.9, 1, 1.25] });
    k.slab([[-.56, 0], [.56, 0], [.3, .5], [-.3, .5]], .05, 0x9FE0DA, { p: [0, .86, -1.45], r: [.75, 0, 0], e: .25 }); for (const s of [-1, 1]) k.strut([s * .56, .86, -1.45], [s * .3, 1.24, -1.1], .045, C.black);
    k.loft([[.1, .42, .42, .92], [.9, .44, .44, .9], [2.1, .3, .3, .7]], 8, C.black);
    for (const s of [-1, 1]) { k.box(.42, .62, 1.3, C.yellow, { p: [s * .98, .1, .5] }); k.box(.3, .46, .1, C.black, { p: [s * 1.0, .1, -.17] }); k.cyl(.12, .15, .8, 7, C.brass, { p: [s * .72, -.5, 1.8], r: [HP + .1, 0, s * .2] }); k.cyl(.12, .15, .8, 7, C.dsteel, { p: [s * .95, -.2, 1.85], r: [HP, 0, s * .25] }); }
    P.fus = part(k);
    k = new Kit(); k.cyl(.8, .74, .7, 12, C.dsteel, { p: [0, .1, 0], r: [HP, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.box(.2, .3, .6, C.steel, { p: [Math.sin(a) * .82, .1 + Math.cos(a) * .82, 0], r: [0, 0, -a] }); } P.eng = part(k, [0, 0, 2.3]);
    for (const s of [1, -1]) {
      k = new Kit(); k.push([0, 0, 0], [0, 0, 0], [s, 1, 1]);
      wing(k, [[-.3, -1.1], [1.6, -.35], [4.6, 1.15], [4.75, 1.7], [4.2, 1.95], [1.7, 1.45], [-.3, 1.5]], .22, C.yellow); wing(k, [[2.35, .02], [3.0, .35], [3.0, 1.74], [2.35, 1.6]], .25, C.black); wing(k, [[3.6, .64], [4.05, .88], [4.05, 1.95], [3.6, 1.86]], .25, C.black);
      k.cyl(.3, .3, .27, 10, C.ivory, { p: [1.05, 0, .55] }); k.cyl(.17, .17, .29, 10, C.red, { p: [1.05, 0, .55] });
      k.slab([[1.0, 0], [2.05, 0], [2.1, .9], [1.75, .85]], .1, C.yellow, { p: [4.5, 0, 0], r: [0, -HP, 0] }); // winglet
      k.loft([[.6, .24, .28], [2.2, .2, .24], [4.5, .12, .16]], 8, (i) => (i ? C.yellow : C.black), { p: [1.65, .02, 0] });
      k.pop(); P[s > 0 ? 'wingR' : 'wingL'] = part(k, [s * .8, -.05, -.2]);
      k = new Kit(); wing(k, [[-.75, -.3], [.75, .3], [.66, .72], [-.8, .2]], .13, 0xD99700, { s: [s, 1, 1] }); P[s > 0 ? 'ailR' : 'ailL'] = { ...part(k, [s * 3.35, 0, 1.68]), of: s > 0 ? 'wingR' : 'wingL' };
      k = new Kit(); wing(k, [[0, -.35], [1.3, .05], [1.3, .35], [0, .35]], .12, C.black, { s: [s, 1, 1], p: [s * .5, -.05, -2.9] }); if (s > 0) P.canR = part(k); else P.canL = part(k);
    }
    k = new Kit(); for (const s of [-1, 1]) k.slab([[-.5, -.35], [.35, 1.55], [.85, 1.6], [.75, -.4]], .13, C.yellow, { p: [s * 2.45, 0, 0], r: [0, -HP, 0] }), k.slab([[-.08, .6], [.12, 1.05], [.82, 1.05], [.8, .6]], .16, C.black, { p: [s * 2.45, 0, 0], r: [0, -HP, 0] }); wing(k, [[-2.4, -.1], [2.4, -.1], [2.4, .5], [-2.4, .5]], .14, C.yellow, { p: [0, .9, 0] }); P.tail = part(k, [0, .1, 4.2]);
    k = new Kit(); wing(k, [[-2.3, 0], [2.3, 0], [2.2, .42], [-2.2, .42]], .1, C.black); P.elev = { ...part(k, [0, .9, .5]), of: 'tail' };
    k = new Kit(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.cyl(.075, .075, 1.7, 6, C.dsteel, { p: [Math.cos(a) * .19, Math.sin(a) * .19, -.5], r: [HP, 0, 0] }); } k.cyl(.3, .3, .12, 10, C.brass, { p: [0, 0, -.35], r: [HP, 0, 0] }); k.cyl(.29, .29, .1, 10, C.black, { p: [0, 0, -1.2], r: [HP, 0, 0] }); k.cyl(.33, .36, .5, 10, C.steel, { p: [0, 0, .2], r: [HP, 0, 0] }); P.gat = part(k, [0, -.16, -4.0]);
    return { P, props: [{ pos: [0, .1, 2.95], r: 1.55, n: 5, col: C.black, tip: C.yellow, rev: 1 }], pilot: [0, 1.2, -.5], barrels: [[.2, -.16, -5.3], [-.2, -.16, -5.3]], exhaust: [[.9, -.5, 2.3], [-.9, -.5, 2.3]], tips: [[5.4, 0, 1.6], [-5.4, 0, 1.6]], sp: [0, -.8, -1.5], r: 5.8, gat: 1,
      zones: [['fus', 0, 0, -1, 1.5], ['fus', 0, 0, .8, 1.4], ['eng', 0, 0, 2.6, 1.2], ['tail', 0, .7, 4.4, 1.8], ['wingR', 2.6, 0, .6, 1.5], ['wingL', -2.6, 0, .6, 1.5], ['wingR', 4.5, 0, 1.2, 1.2], ['wingL', -4.5, 0, 1.2, 1.2]] };
  },
  // ================= IRON TUSK =================
  tusk() {
    const T = C.turq, D = C.dturq, P = {}, rings = [[-3.9, .5, .6, -.1, .8], [-3.3, 1.1, 1.05, -.08, .8], [-1.6, 1.36, 1.38, 0, .8], [.4, 1.34, 1.4, .02, .8], [2.0, 1.02, 1.1, .12, .85], [3.0, .78, .88, .2, .9]];
    let k = new Kit();
    k.loft(rings, 14, (i, j) => (i === 1 && (j < 7) ? C.dsteel : j >= 8 && j <= 12 ? C.ivory : i === 3 ? D : T));
    for (const s of [-1, 1]) { k.cyl(.001, .3, 1.7, 8, C.ivory, { p: [s * .82, -.7, -4.3], r: [-HP + .5, 0, s * .25], e: .2 }); k.tor(.31, .08, C.brass, { p: [s * .78, -.98, -3.6], r: [.4, 0, 0] }, 5, 10); k.box(.1, 1.1, 1.5, C.steel, { p: [s * 1.36, .05, -.6], r: [0, 0, 0] }); k.box(.11, .5, .9, C.yellow, { p: [s * 1.3, .2, 1.0], r: [0, s * .12, 0] });
      k.cyl(.36, .4, 1.8, 9, C.dsteel, { p: [s * 1.5, -.55, -2.2], r: [HP, 0, 0] }); k.cyl(.2, .22, 2.3, 9, C.steel, { p: [s * 1.5, -.55, -3.9], r: [HP, 0, 0] }); k.cyl(.34, .28, .5, 9, C.black, { p: [s * 1.5, -.55, -4.95], r: [HP, 0, 0] }); for (let i = 0; i < 3; i++) k.tor(.26, .05, C.brass, { p: [s * 1.5, -.55, -3.2 - i * .35] }, 5, 9); }
    shark(k, rfOf(rings), -3.75, -2.2, -.05, .46);
    k.tor(.76, .15, C.dleather, { p: [0, 1.32, -.3], r: [HP, 0, 0], s: [.88, 1.2, 1] }, 6, 14); k.cyl(.66, .66, .1, 12, C.black, { p: [0, 1.3, -.3], s: [.9, 1, 1.2] }); k.slab([[-.7, 0], [.7, 0], [.55, .6], [-.55, .6]], .09, 0x9FE0DA, { p: [0, 1.3, -1.35], r: [.3, 0, 0], e: .25 }); for (const s of [-1, 0, 1]) k.strut([s * .66, 1.3, -1.37], [s * .52, 1.9, -1.18], .06, C.dsteel);
    k.loft([[.55, .62, .56, 1.24], [1.6, .5, .46, 1.05], [3.0, .26, .24, .9]], 8, D); k.box(1.1, .5, 2.6, C.dsteel, { p: [0, -1.4, -.6] }); k.box(.8, .3, .7, C.brass, { p: [0, -1.66, -1.2] });
    P.fus = part(k);
    k = new Kit(); k.box(1.3, .4, .8, C.dsteel, {}); k.box(1.0, .5, .5, C.steel, { p: [0, .1, 0] }); P.eng = part(k, [0, 1.15, -2.3]);
    for (const s of [1, -1]) {
      k = new Kit(); k.push([0, 0, 0], [0, 0, 0], [s, 1, 1]);
      wing(k, [[-.3, -1.7], [4.6, -1.35], [5.5, -.75], [5.55, .65], [4.9, .95], [-.3, 1.35]], .42, T); wing(k, [[4.0, -1.42], [4.5, -1.4], [4.5, 1.02], [4.0, 1.05]], .46, C.yellow); wing(k, [[-.3, -1.8], [4.6, -1.44], [4.6, -1.05], [-.3, -1.3]], .47, C.dsteel);
      const nr = [[-2.9, .56, .56], [-2.7, .8, .8], [-1.4, .86, .86], [.6, .66, .66], [1.7, .3, .32]]; k.loft(nr, 12, (i) => (i === 0 ? C.brass : i === 1 ? D : T), { p: [2.55, .05, 0] }); k.cyl(.55, .55, .1, 10, C.black, { p: [2.55, .05, -2.88], r: [HP, 0, 0] });
      for (let i = 0; i < 3; i++) k.cyl(.13, .17, .8, 7, i ? C.dsteel : C.brass, { p: [2.55 + (i - 1) * .42, .72 - Math.abs(i - 1) * .16, .1], r: [HP - .5, 0, 0] });
      k.box(1.0, .1, 1.0, C.steel, { p: [.95, .23, .1], r: [0, .15, 0] }); k.box(.6, .1, .7, C.brass, { p: [4.85, .22, -.2], r: [0, -.1, 0] }); k.cyl(.3, .24, 1.9, 8, C.red, { p: [4.3, -.55, -.2], r: [HP, 0, 0] }); k.strut([4.3, -.5, -.2], [4.3, 0, -.2], .1, C.dsteel);
      k.pop(); P[s > 0 ? 'wingR' : 'wingL'] = part(k, [s * 1.15, .1, -.1]);
      k = new Kit(); wing(k, [[-.9, 0], [.9, -.06], [.85, .55], [-.9, .6]], .2, D); P[s > 0 ? 'ailR' : 'ailL'] = { ...part(k, [s * 4.1, 0, 1.0]), of: s > 0 ? 'wingR' : 'wingL' };
    }
    k = new Kit(); k.loft([[0, .78, .88, 0, .9], [1.3, .52, .66, .1], [2.6, .24, .36, .2]], 12, (i, j) => (j >= 7 && j <= 11 ? C.ivory : T)); wing(k, [[-2.6, 1.15], [2.6, 1.15], [2.6, 2.05], [-2.6, 2.05]], .2, T, { p: [0, .25, 0] }); for (const s of [-1, 1]) k.slab([[1.0, -.4], [1.3, 1.4], [2.1, 1.45], [2.2, -.4]], .18, T, { p: [s * 2.6, .2, 0], r: [0, -HP, 0] }), k.slab([[1.18, .7], [1.24, 1.05], [2.13, 1.05], [2.15, .7]], .21, C.yellow, { p: [s * 2.6, .2, 0], r: [0, -HP, 0] });
    P.tail = part(k, [0, .2, 3.0]);
    k = new Kit(); wing(k, [[-2.45, 0], [2.45, 0], [2.4, .5], [-2.4, .5]], .14, D); P.elev = { ...part(k, [0, .25, 2.05]), of: 'tail' };
    return { P, props: [{ pos: [3.7, .15, -3.15], r: 1.7, n: 4, col: C.yellow, tip: C.yellow }, { pos: [-3.7, .15, -3.15], r: 1.7, n: 4, col: C.yellow, tip: C.yellow, rev: 1 }], pilot: [0, 1.68, -.25], barrels: [[1.5, -.55, -5.3], [-1.5, -.55, -5.3]], exhaust: [[3.7, .9, .5], [-3.7, .9, .5]], tips: [[6.7, .1, 0], [-6.7, .1, 0]], sp: [0, -1.6, -2], r: 7,
      zones: [['fus', 0, 0, -1.6, 1.9], ['fus', 0, 0, 1, 1.8], ['eng', 0, .6, -3, 1.4], ['tail', 0, .6, 4.6, 2.1], ['wingR', 3.7, .1, -1, 1.7], ['wingL', -3.7, .1, -1, 1.7], ['wingR', 5.7, .1, 0, 1.3], ['wingL', -5.7, .1, 0, 1.3]] };
  },
  // ================= ENEMIES =================
  hunter: () => scrap({ a: 0x5B3A6E, b: 0x3A2748, c: 0xFF8A1E, gull: 1 }),
  bomber() {
    const A = 0x7C7A46, B = 0x4F4E33, E = 0xFFD23A, P = {}; let k = new Kit();
    k.loft([[-5.4, .7, .75, -.1], [-4.6, 1.5, 1.5, -.1], [-2, 1.95, 1.95, 0], [1.6, 1.9, 1.9, .05], [4.2, 1.25, 1.35, .3]], 12, (i, j) => (i === 0 ? 0x9FE0DA : i === 2 && j % 2 ? B : j > 6 && j < 11 ? B : A)); for (let i = 0; i < 6; i++) k.tor(.72 + (i % 2) * .7, .07, C.dsteel, { p: [0, -.1, -5.3 + (i % 2) * .6] }, 4, 10);
    bust(k, [0, 1.95, -2.6], 1.25); k.box(2.0, .6, 4.4, C.dsteel, { p: [0, -1.85, -.3] }); for (let i = 0; i < 4; i++) k.cyl(.3, .3, 1.5, 7, C.red, { p: [(i % 2 ? 1 : -1) * .5, -2.2, -1.4 + (i >> 1) * 2], r: [HP, 0, 0] }), k.cyl(0, .3, .5, 7, C.yellow, { p: [(i % 2 ? 1 : -1) * .5, -2.2, -2.4 + (i >> 1) * 2], r: [-HP, 0, 0] });
    k.sph(.8, C.steel, { p: [0, 2.0, 1.2] }); for (const s of [-1, 1]) { k.cyl(.1, .1, 1.7, 6, C.black, { p: [s * .25, 2.3, 2.2], r: [HP - .2, 0, 0] }); k.cyl(.36, .36, .1, 10, E, { p: [s * 1.45, .55, -3.6], r: [HP, 0, s * HP * .8], e: 1 }); } P.fus = part(k);
    k = new Kit(); k.box(2.6, .3, 1.6, B, {}); P.eng = part(k, [0, 1.4, -1]);
    for (const s of [1, -1]) { k = new Kit(); k.push([0, 0, 0], [0, 0, s * .05], [s, 1, 1]); wing(k, [[-.3, -1.9], [7.5, -1.0], [8.6, -.3], [8.6, .7], [7.6, 1.0], [-.3, 1.7]], .45, A); wing(k, [[5.4, -1.32], [6.2, -1.22], [6.2, 1.2], [5.4, 1.28]], .5, E, { e: .15 });
      for (const x of [2.4, 4.7]) { k.loft([[-3, .55, .55], [-2.8, .74, .74], [-1, .78, .78], [1.6, .3, .3]], 10, (i) => (i ? B : C.steel), { p: [x, 0, 0] }); k.cyl(.5, .5, .1, 8, C.black, { p: [x, 0, -3], r: [HP, 0, 0] }); } k.pop(); P[s > 0 ? 'wingR' : 'wingL'] = part(k, [s * 1.7, .4, -.6]); }
    k = new Kit(); k.loft([[0, 1.25, 1.35], [2, .7, .8, .2], [4.2, .5, .5, .4]], 10, A); wing(k, [[-4, 2.2], [4, 2.2], [4, 3.9], [-4, 3.9]], .3, A, { p: [0, .5, 0] }); for (const s of [-1, 1]) k.slab([[2.0, -.9], [2.7, 2.3], [3.7, 2.4], [4.1, -.8]], .26, A, { p: [s * 4, .5, 0], r: [0, -HP, 0] }), k.slab([[2.3, .8], [2.55, 1.5], [3.85, 1.5], [3.92, .8]], .3, E, { p: [s * 4, .5, 0], r: [0, -HP, 0], e: .15 }); P.tail = part(k, [0, .3, 4.2]);
    const pr = (x, r) => ({ pos: [x, .4, -3.75], r: 1.55, n: 3, col: C.dsteel, tip: C.yellow, rev: r });
    return { P, props: [pr(4.1, 0), pr(6.4, 0), pr(-4.1, 1), pr(-6.4, 1)], barrels: [[.25, 2.4, 3], [-.25, 2.4, 3]], exhaust: [[5, .8, 1], [-5, .8, 1]], tips: [[10.2, .6, 0], [-10.2, .6, 0]], sp: [0, -2.4, -2], r: 10.5,
      zones: [['fus', 0, 0, -3, 2.4], ['fus', 0, 0, .6, 2.5], ['eng', 0, 1.4, -1, 1.6], ['tail', 0, .8, 6, 2.4], ['wingR', 4.2, .4, -1.2, 2.3], ['wingL', -4.2, .4, -1.2, 2.3], ['wingR', 8, .5, -.6, 2.2], ['wingL', -8, .5, -.6, 2.2]] };
  },
  rammer() {
    const A = 0xE2701A, B = 0x3B3036, P = {}; let k = new Kit();
    k.loft([[-2.6, 1.35, 1.35], [-1, 1.5, 1.5], [1.2, 1.3, 1.3], [2.6, .85, .9]], 12, (i, j) => (i === 1 ? (j % 2 ? C.yellow : B) : A)); bust(k, [0, 1.45, .2], 1.1, B); for (const s of [-1, 1]) k.cyl(.42, .3, 2.6, 8, C.dsteel, { p: [s * 1.35, -.2, 1.6], r: [HP, 0, 0] }), k.cyl(.36, .36, .1, 8, C.glow, { p: [s * 1.35, -.2, 2.95], r: [HP, 0, 0], e: 1 }); P.fus = part(k);
    k = new Kit(); k.cyl(1.55, 1.55, .6, 10, C.steel, { p: [0, 0, 0], r: [HP, 0, 0] }); k.cyl(1.2, 0, 2.9, 7, C.dsteel, { p: [0, 0, -1.7], r: [HP, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.cyl(.001, .26, 1.3, 5, C.ivory, { p: [Math.cos(a) * 1.35, Math.sin(a) * 1.35, -.8], r: [-HP, 0, 0] }); } P.eng = part(k, [0, 0, -2.9]);
    for (const s of [1, -1]) { k = new Kit(); k.push([0, 0, 0], [0, 0, 0], [s, 1, 1]); wing(k, [[-.3, -.6], [2.9, .5], [3.3, 1.7], [2.7, 1.9], [-.3, 1.4]], .3, A); wing(k, [[1.5, .02], [2.1, .24], [2.1, 1.75], [1.5, 1.65]], .34, B); k.cyl(.001, .2, 1.2, 5, C.ivory, { p: [3.0, 0, .2], r: [-HP, 0, 0] }); k.pop(); P[s > 0 ? 'wingR' : 'wingL'] = part(k, [s * 1.3, 0, -.4]); }
    k = new Kit(); for (let i = 0; i < 3; i++) k.push([0, 0, 0], [0, 0, i / 3 * TAU]), k.slab([[-.6, .5], [.6, 2.2], [1.3, 2.2], [1.1, .4]], .2, i ? A : C.yellow, { r: [0, -HP, 0] }), k.pop(); k.loft([[-.2, .85, .9], [1.0, .5, .5]], 9, B); P.tail = part(k, [0, 0, 2.7]);
    return { P, props: [], drill: 1, barrels: [], exhaust: [[1.35, -.2, 3], [-1.35, -.2, 3]], tips: [[4.4, 0, 1], [-4.4, 0, 1]], sp: [0, 0, -3], r: 5, zones: [['eng', 0, 0, -3.4, 1.9], ['fus', 0, 0, 0, 2], ['tail', 0, .3, 3, 1.7], ['wingR', 3, 0, .4, 1.6], ['wingL', -3, 0, .4, 1.6]] };
  },
  fang: () => scrap({ a: 0x8E1220, b: 0x1E1922, c: 0xFF4A3A, sweep: -1, fang: 1 }),
  maw: () => scrap({ a: 0x74798A, b: 0x33343E, c: 0xFFBF20, sweep: 0, maw: 1 }),
  viper: () => scrap({ a: 0x4A2A8C, b: 0x1D1838, c: 0x4DF0E0, sweep: 1, volt: 1 }),
};

// shared scrap-fighter builder for hunters and aces
function scrap(o) {
  const { a: A, b: B, c: E } = o, P = {}, ace = o.fang || o.maw || o.volt, w = o.maw ? 1.35 : 1; let k = new Kit();
  const rings = [[-2.4, .82 * w, .86 * w, -.04], [-.8, .94 * w, 1.0 * w], [1.0, .8 * w, .92 * w, .05], [2.4, .52, .66, .14]];
  k.loft(rings, 10, (i, j) => (j >= 6 && j <= 8 ? B : i === 2 ? B : A)); bust(k, [0, 1.25 * (o.maw ? 1.2 : 1), .1], .95, B);
  k.slab([[-.5, 0], [.5, 0], [.3, .45], [-.3, .45]], .06, 0xBCE8E0, { p: [0, .98 * (o.maw ? 1.2 : 1), -.9], r: [.6, 0, 0], e: .3 });
  for (const s of [-1, 1]) { k.box(.1, .5, 1.1, C.dsteel, { p: [s * .95 * w, .05, -.2] }); for (let i = 0; i < 2; i++) k.cyl(.12, .15, .6, 6, C.dsteel, { p: [s * 1.0 * w, -.3 + i * .32, -1.6], r: [HP - .2, 0, s * -.4] }); }
  if (o.volt) for (let i = 0; i < 3; i++) k.tor(1.0 - i * .1, .1, E, { p: [0, 0, .9 + i * .55], e: .9 }, 6, 14);
  if (ace) { k.slab([[.2, .7], [1.2, 1.75], [2.4, .75]], .14, E, { r: [0, -HP, 0], e: .3 }); }
  P.fus = part(k);
  const cr = o.maw ? [[-2.2, 1.0, 1.0], [-1.4, 1.3, 1.3], [.1, 1.12, 1.16]] : [[-2.4, .34, .34, -.05], [-1.7, .66, .68, -.04], [0, .84, .88, -.02]]; k = new Kit(); k.loft(cr, 10, (i) => (i ? A : B)); shark(k, rfOf(cr), cr[0][0] + .15, -.1, -.1, o.maw ? .75 : .55, false);
  for (const s of [-1, 1]) k.cyl(.2, .2, .08, 8, E, { p: [s * (o.maw ? .95 : .6), o.maw ? .85 : .5, -.9], r: [HP, 0, s * HP * .75], e: 1 });
  if (o.maw) for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) / 7 * Math.PI; k.cyl(.001, .2, .9, 5, C.ivory, { p: [Math.cos(a) * .95, Math.sin(a) * .95, -2.4], r: [-HP, 0, 0], e: .2 }); }
  P.eng = part(k, [0, 0, -2.4]);
  const sw = (o.sweep || 0) * 1.5;
  for (const s of [1, -1]) {
    k = new Kit(); k.push([0, 0, 0], [0, 0, 0], [s, 1, 1]);
    if (o.gull) { k.push([0, 0, 0], [0, 0, .42]); wing(k, [[-.3, -1.2], [2.0, -1.0], [2.0, .9], [-.3, 1.1]], .28, A); k.pop(); k.push([1.8, .82, 0], [0, 0, -.2]); wing(k, [[0, -1.02], [2.6, -.6], [3.3, .1], [3.0, .8], [0, .95]], .24, A); wing(k, [[1.5, -.86], [2.15, -.74], [2.15, .92], [1.5, .95]], .28, E, { e: .2 }); k.pop(); }
    else { wing(k, [[-.3, -1.3], [2.6, -.9 + sw * .5], [4.9, -.4 + sw], [5.1, .3 + sw], [4.4, .7 + sw], [-.3, 1.2]], .28, A); wing(k, [[2.9, -.85 + sw * .58], [3.6, -.7 + sw * .72], [3.6, .85 + sw * .7], [2.9, 1.0 + sw * .55]], .32, E, { e: .25 });
      if (o.fang) for (let i = 0; i < 4; i++) k.slab([[-.24, 0], [.24, 0], [0, -.8]], .2, C.ivory, { p: [1.0 + i * .9, 0, -1.1 + (1.0 + i * .9) * .16 + sw * (.25 + i * .22)], r: [HP, 0, 0], e: .2 });
      if (o.volt) { k.cyl(.22, .22, 1.7, 8, E, { p: [4.9, 0, .1 + sw], r: [HP, 0, 0], e: .9 }); } }
    k.cyl(.13, .13, 1.6, 7, C.black, { p: [1.3, .1 + (o.gull ? .55 : 0), -1.8], r: [HP, 0, 0] }); k.box(.4, .36, .8, B, { p: [1.3, .1 + (o.gull ? .55 : 0), -1.0] });
    k.pop(); P[s > 0 ? 'wingR' : 'wingL'] = part(k, [s * .8 * w, -.1, -.1]);
  }
  k = new Kit(); k.loft([[0, .52, .66], [2.3, .18, .28, .15]], 9, A);
  if (o.volt) for (const r of [.7, -.7, Math.PI - .7, Math.PI + .7]) k.slab([[.9, .2], [1.7, 1.8], [2.3, 1.8], [2.3, .2]], .16, A, { r: [0, -HP, 0] }), k.push([0, .1, 0], [0, 0, r]).slab([[.9, .2], [1.7, 1.9], [2.3, 1.9], [2.3, .2]], .14, E, { r: [0, -HP, 0], e: .3 }).pop();
  else { wing(k, [[-2.0, 1.3], [2.0, 1.3], [2.0, 2.2], [-2.0, 2.2]], .18, A, { p: [0, .15, 0] }); for (const s of [-1, 1]) k.slab([[1.1, -.4], [1.6, 1.35], [2.3, 1.4], [2.4, -.4]], .16, A, { p: [s * 2.0, .15, 0], r: [0, -HP, 0] }), k.slab([[1.36, .5], [1.48, .9], [2.33, .9], [2.35, .5]], .19, E, { p: [s * 2.0, .15, 0], r: [0, -HP, 0], e: .2 }); }
  P.tail = part(k, [0, .14, 2.4]);
  const y = o.gull ? .55 : 0;
  return { P, props: [{ pos: [0, -.03, -4.9 + (o.maw ? .15 : 0)], r: o.maw ? 2 : 1.7, n: o.maw ? 4 : 3, col: B, tip: E }], barrels: [[2.1, y, -3], [-2.1, y, -3]], exhaust: [[1.2, 0, -1], [-1.2, 0, -1]], tips: [[5.7, o.gull ? 1 : 0, sw], [-5.7, o.gull ? 1 : 0, sw]], sp: [0, -1, -2], r: 6.2,
    zones: [['fus', 0, 0, 0, 1.7 * w], ['eng', 0, 0, -3.2, 1.5 * w], ['tail', 0, .5, 3.8, 1.7], ['wingR', 2.6, y, 0, 1.6], ['wingL', -2.6, y, 0, 1.6], ['wingR', 4.8, y * 1.6, sw * .7, 1.5], ['wingL', -4.8, y * 1.6, sw * .7, 1.5]] };
}

const propCache = {};
export class PlaneView {
  constructor(kind, player = false) {
    const d = (this.def = planeDef(kind)); this.kind = kind; this.player = player; this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.mat = ink({ panel: player ? 1.35 : 1.7, chip: player ? .13 : .09 }); this.parts = {}; this.inks = [];
    const names = Object.keys(d.P); for (const pass of [0, 1]) for (const n of names) { const p = d.P[n]; if (!!p.of !== !!pass) continue; const m = inked(p.geo, this.mat, player ? 2.7 : 2.9); m.position.set(...p.pos); (p.of ? this.parts[p.of] : this.g).add(m); this.parts[n] = m; this.inks.push(m.children[0]); }
    this.props = d.props.map(p => { const k = kind + p.r; const m = inked(propCache[k] || (propCache[k] = propGeo(p.r, p.n, p.col, p.tip)), this.mat, 2); const h = new THREE.Group(); h.position.set(...p.pos); if (kind === 'yellow') m.rotation.y = 0; h.add(m); const disc = new THREE.Mesh(discGeo, discMat); disc.scale.setScalar(p.r); h.add(disc); m.userData.rev = p.rev ? -1 : 1; this.g.add(h); this.inks.push(m.children[0]); return m; });
    if (player && d.pilot) { this.orc = new Orc(this.mat); this.orc.g.position.set(...d.pilot); this.orc.g.scale.setScalar(1.12); this.parts.fus.add(this.orc.g); }
    this.gat = 0; this.hit = 0; this.far = false;
  }
  reset() { for (const n in this.parts) { this.parts[n].visible = true; } this.props.forEach(p => (p.parent.visible = true)); this.mat.uniforms.uChar.value = 0; this.hit = 0; this.mat.uniforms.uHit.value = 0; this.g.visible = true; }
  setFar(f) { if (f !== this.far) { this.far = f; for (const m of this.inks) m.visible = !f; } }
  update(dt, s) { // s: {sx, sy, spd(0..1), firing}
    const sp = (26 + s.spd * 30) * dt; for (const p of this.props) p.rotation.z += sp * p.userData.rev;
    this.hit = Math.max(0, this.hit - dt * 9); this.mat.uniforms.uHit.value = Math.min(.7, this.hit);
    const P = this.parts;
    if (this.player) {
      const sx = s.sx, sy = s.sy; if (P.ailL) { P.ailL.rotation.x = -sx * .5; P.ailR.rotation.x = sx * .5; } if (P.elev) P.elev.rotation.x = sy * .5; if (P.rud) P.rud.rotation.y = -sx * .45;
      this.gat = damp(this.gat, s.firing ? 46 : 0, s.firing ? 9 : 2.2, dt); if (P.gat) P.gat.rotation.z -= this.gat * dt;
      this.orc.update(dt, sx, sy, s.spd, s.firing ? 1 : 0);
    } else if (this.def.drill) P.eng.rotation.z += dt * (s.charge ? 26 : 6);
  }
}
const discMat = ink({ ghost: .16, double: true });
export { C as COL };
