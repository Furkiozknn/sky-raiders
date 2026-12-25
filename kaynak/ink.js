import * as THREE from 'three';
import { V, rng, TAU, clamp } from './core.js';

// ---------- tileable noise used by paint chips, clouds, sea and sky ----------
function noiseTexture(n = 256) {
  const r = rng(77), out = new Uint8Array(n * n * 4);
  const layer = (cells) => { const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r(); return (x, y) => {
    const fx = x * cells / n, fy = y * cells / n, x0 = fx | 0, y0 = fy | 0; let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = g[(y0 % cells) * cells + x0 % cells], b = g[(y0 % cells) * cells + (x0 + 1) % cells], c = g[((y0 + 1) % cells) * cells + x0 % cells], d = g[((y0 + 1) % cells) * cells + (x0 + 1) % cells];
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }; };
  const chans = [0, 1, 2, 3].map(() => [layer(8), layer(16), layer(32), layer(64)]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    const L = chans[c]; out[(y * n + x) * 4 + c] = 255 * clamp((L[0](x, y) * .5 + L[1](x, y) * .27 + L[2](x, y) * .15 + L[3](x, y) * .08 - .5) * 1.5 + .5);
  }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const U = {
  uTime: { value: 0 }, uSun: { value: V(.4, .5, -.6).normalize() }, uSunC: { value: new THREE.Color() }, uSunV: { value: V(.4, .5, -.6).normalize() },
  uSkyT: { value: new THREE.Color() }, uSkyM: { value: new THREE.Color() }, uSkyB: { value: new THREE.Color() },
  uLit: { value: new THREE.Color() }, uShd: { value: new THREE.Color() }, uRimC: { value: new THREE.Color() }, uSea: { value: new THREE.Color() },
  uFog: { value: .0004 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uDot: { value: 5 }, uNoise: { value: noiseTexture() },
  uClipY: { value: -1e5 }, uNight: { value: 0 }, uStorm: { value: 0 }, uPx: { value: 1 },
};

export const SKY_GLSL = `
uniform vec3 uSkyT,uSkyM,uSkyB,uSunV,uSunC; uniform float uFlash;
vec3 skyGrad(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uSkyB,uSkyM,smoothstep(0.,.2,h)); c=mix(c,uSkyT,smoothstep(.14,.75,h));
  float s=max(dot(d,uSunV),0.); float s4=s*s*s*s;
  return c+uSunC*(s4*.14+s4*s4*s4*.2)+uFlash*vec3(.35,.4,.5);
}`;

const VERT = `
attribute vec4 aCol; varying vec3 vN,vW,vO,vON; varying vec4 vC;
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  vec4 w=modelMatrix*p; vW=w.xyz; vN=mat3(modelMatrix)*n; vO=position; vON=normal; vC=aCol;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const FRAG = `
varying vec3 vN,vW,vO,vON; varying vec4 vC;
uniform vec3 uLit,uShd,uRimC,uSun; uniform float uFog,uPanel,uChip,uDot,uClipY,uHit,uChar,uSoft,uNight,uTime,uGhost; uniform sampler2D uNoise;
${SKY_GLSL}
void main(){
  if(vW.y<uClipY) discard;
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  vec3 E=cameraPosition-vW; float dist=length(E); E/=dist;
  vec3 col=vC.rgb; float em=vC.a;
  #ifdef PANEL
    vec3 an=abs(vON); vec2 q=an.x>an.y&&an.x>an.z?vO.zy:(an.y>an.z?vO.xz:vO.xy);
    vec2 g=q/uPanel; float fw=max(length(dFdx(g)),length(dFdy(g))); float fade=(1.-smoothstep(.05,.3,fw))*(1.-em);
    if(fade>.01){
      g.x+=mod(floor(g.y),2.)*.5; vec2 f=abs(fract(g)-.5); float m=max(f.x,f.y);
      float ln=smoothstep(.478-fw,.488,m);
      vec2 rv=fract(g*7.)-.5; float riv=step(.4,m)*(1.-ln)*(1.-smoothstep(.2,.3,length(rv)))*(1.-smoothstep(.02,.07,fw));
      float n=texture2D(uNoise,q*uChip).r*.62+texture2D(uNoise,q*uChip*5.1).g*.38;
      float c=smoothstep(.69,.705,n+ln*.09); float edge=smoothstep(.665,.69,n+ln*.09)-c;
      col*=.9+.24*(texture2D(uNoise,q*uChip*.6).b);
      col=mix(col,mix(vec3(.36,.33,.34),vec3(.8,.75,.66),texture2D(uNoise,q*uChip*9.).a),c*.75*fade);
      col*=1.-edge*.4*fade; col*=1.-ln*.42*fade; col=mix(col,col*.5,riv*fade*.75);
    }
  #endif
  col=mix(col,vec3(.09,.075,.09),uChar*(1.-em*.5));
  float d=dot(N,uSun);
  float a=smoothstep(-.03-uSoft,.03+uSoft,d-.06), b=smoothstep(-.02-uSoft,.02+uSoft,d-.58);
  vec2 hp=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot; float dots=length(fract(hp)-.5);
  float ht=(1.-a)*step(dots,.5*smoothstep(-.6,.08,d))*.3;
  float ht2=a*(1.-b)*step(dots,.42*smoothstep(.2,.6,d))*.16;
  vec3 L=mix(uShd,uLit,clamp(a*.76+ht+ht2+b*.24,0.,1.)); L+=uFlash*.5; L*=.93+.07*N.y;
  float fr=1.-max(dot(N,E),0.);
  vec3 c=col*L; c+=uRimC*smoothstep(.62,.7,fr*(.55+.45*smoothstep(-.4,.5,d)))*(.35+.65*uNight);
  c+=uSunC*step(.955,dot(reflect(-uSun,N),E))*.35*step(uSoft,.01)*a;
  c=mix(c,vC.rgb*1.12,em); c=mix(c,vec3(1.,.96,.82),uHit);
  float fo=1.-exp(-dist*uFog*(1.-em*.55)); vec3 fc=skyGrad(normalize(vec3(-E.x,max(-E.y,0.)+.025,-E.z)));
  c=mix(c,fc,fo);
  #ifdef GHOST
    gl_FragColor=vec4(c,uGhost);
  #else
    gl_FragColor=vec4(c,1.);
  #endif
}`;

export function ink(o = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: o.double ? THREE.DoubleSide : THREE.FrontSide, defines: {},
    uniforms: { ...U, uPanel: { value: o.panel || 1 }, uChip: { value: o.chip || .08 }, uHit: { value: 0 }, uChar: { value: 0 }, uSoft: { value: o.soft || 0 }, uGhost: { value: 1 } },
  });
  if (o.panel) m.defines.PANEL = 1;
  if (o.ghost) { m.defines.GHOST = 1; m.transparent = true; m.depthWrite = false; m.uniforms.uGhost.value = o.ghost; }
  return m;
}

// Inverted-hull ink outline with near-constant pixel width.
const OVERT = `
attribute vec3 aS; uniform vec2 uRes; uniform float uW,uFog,uPx; varying float vF; varying vec3 vD; varying float vY;
void main(){
  vec4 p=vec4(position,1.); vec3 n=aS;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  vec4 w=modelMatrix*p; vec3 wn=normalize(mat3(modelMatrix)*n); vD=w.xyz-cameraPosition; float dist=length(vD); vY=w.y;
  vec4 c=projectionMatrix*viewMatrix*w; vec2 e=(projectionMatrix*viewMatrix*vec4(wn,0.)).xy;
  float px=uW*uPx*clamp(95./max(dist,1.),.42,1.25);
  c.xy+=normalize(e+1e-5)*px*2./uRes*c.w; c.z+=.0002*c.w; vF=1.-exp(-dist*uFog*1.15); gl_Position=c;
}`;
const OFRAG = `varying float vF; varying vec3 vD; varying float vY; uniform float uClipY,uNight; uniform vec3 uInk; ${SKY_GLSL}
void main(){ if(vY<uClipY) discard; gl_FragColor=vec4(mix(uInk,skyGrad(normalize(vec3(vD.x,max(vD.y,0.)+.025*length(vD),vD.z))),vF),1.); }`;
const outs = {};
export function outline(w = 2.6, color = 0x201A25) {
  const k = w + '_' + color; if (outs[k]) return outs[k];
  return (outs[k] = new THREE.ShaderMaterial({ vertexShader: OVERT, fragmentShader: OFRAG, side: THREE.BackSide, uniforms: { ...U, uW: { value: w }, uInk: { value: rgb(color) } } }));
}

const cc = new Map();
export function rgb(hex) { // plain sRGB triplet, no colour management
  let c = cc.get(hex); if (!c) { c = new THREE.Color(); c.r = ((hex >> 16) & 255) / 255; c.g = ((hex >> 8) & 255) / 255; c.b = (hex & 255) / 255; cc.set(hex, c); } return c;
}

// ---------- geometry kit: merge coloured primitives into one buffer ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _s = V(), _n3 = new THREE.Matrix3(), _a = V(), _b = V(), _c = V();
const cache = {};
const geo = (k, f) => { if (!cache[k]) { const g = f(); cache[k] = g.index ? g.toNonIndexed() : g; } return cache[k]; };
export class Kit {
  constructor() { this.P = []; this.N = []; this.C = []; this.stack = [new THREE.Matrix4()]; }
  push(p = [0, 0, 0], r = [0, 0, 0], s = 1) { const S = Array.isArray(s) ? s : [s, s, s]; _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...S)); this.stack.push(this.stack[this.stack.length - 1].clone().multiply(_m)); return this; }
  pop() { this.stack.pop(); return this; }
  add(g, color, o = {}) {
    const S = o.s ? (Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]) : [1, 1, 1];
    _m.compose(_p.set(...(o.p || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.r || [0, 0, 0]))), _s.set(...S)); _m.premultiply(this.stack[this.stack.length - 1]);
    const flip = _m.determinant() < 0; _n3.getNormalMatrix(_m);
    const P = g.attributes.position, N = g.attributes.normal, c = rgb(color), em = o.e || 0;
    for (let i = 0; i < P.count; i += 3) for (let k = 0; k < 3; k++) {
      const j = i + (flip ? 2 - k : k); _a.fromBufferAttribute(P, j).applyMatrix4(_m); _b.fromBufferAttribute(N, j).applyMatrix3(_n3).normalize();
      this.P.push(_a.x, _a.y, _a.z); this.N.push(_b.x, _b.y, _b.z); this.C.push(c.r, c.g, c.b, em);
    }
    return this;
  }
  box(w, h, d, c, o) { return this.add(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), c, { ...o, s: mul(o && o.s, w, h, d) }); }
  cyl(rt, rb, h, n, c, o) { return this.add(geo(`c${(rt / rb).toFixed(3)}_${n}_${rb === 0}`, () => (rb === 0 ? new THREE.CylinderGeometry(1, 0, 1, n) : new THREE.CylinderGeometry(rt / rb, 1, 1, n))), c, { ...o, s: mul(o && o.s, rb || rt, h, rb || rt) }); }
  sph(r, c, o, d = 1) { return this.add(geo('s' + d, () => new THREE.IcosahedronGeometry(1, d)), c, { ...o, s: mul(o && o.s, r, r, r) }); }
  rock(r, c, o) { return this.add(geo('rk', () => { const g = new THREE.IcosahedronGeometry(1, 1), q = rng(5), P = g.attributes.position, m = {}; for (let i = 0; i < P.count; i++) { const k = P.getX(i).toFixed(2) + P.getY(i).toFixed(2) + P.getZ(i).toFixed(2), f = m[k] || (m[k] = .78 + q() * .4); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); } g.computeVertexNormals(); return g; }), c, { ...o, s: mul(o && o.s, r, r, r) }); }
  tor(r, t, c, o, a = 6, b = 16, arc = TAU) { return this.add(geo(`t${(t / r).toFixed(3)}_${a}_${b}_${arc.toFixed(2)}`, () => new THREE.TorusGeometry(1, t / r, a, b, arc)), c, { ...o, s: mul(o && o.s, r, r, r) }); }
  // flat polygon extruded by thickness t along local z. pts: [[x,y],...]
  slab(pts, t, c, o) { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return this.add(g.index ? g.toNonIndexed() : g, c, o); }
  // loft along z. rings: [z, rx, ry, oy, pow]; color: hex | (zi, ai, n) => hex
  loft(rings, n, color, o) {
    const pt = (r, a) => { const p = r[4] || 1, ca = Math.cos(a), sa = Math.sin(a); return V(Math.sign(ca) * Math.abs(ca) ** p * r[1], (r[3] || 0) + Math.sign(sa) * Math.abs(sa) ** p * r[2], r[0]); };
    const by = {}; const put = (c, ...v) => { (by[c] || (by[c] = [])).push(...v); };
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
      const a0 = j / n * TAU, a1 = (j + 1) / n * TAU, A = pt(rings[i], a0), B = pt(rings[i], a1), C = pt(rings[i + 1], a0), D = pt(rings[i + 1], a1);
      const nr = (r, q, a) => { const nx = rings[Math.min(i + (q ? 2 : 1), rings.length - 1)], pv = rings[Math.max(i - (q ? 0 : 1), 0)], sl = ((pv[1] + pv[2]) - (nx[1] + nx[2])) / 2 / Math.max(.01, nx[0] - pv[0]); return V(Math.cos(a) / Math.max(r[1], .05), Math.sin(a) / Math.max(r[2], .05), 0).normalize().setZ(sl).normalize(); };
      const nA = nr(rings[i], 0, a0), nB = nr(rings[i], 0, a1), nC = nr(rings[i + 1], 1, a0), nD = nr(rings[i + 1], 1, a1), c = typeof color === 'function' ? color(i, j, n) : color;
      put(c, A, nA, B, nB, C, nC, B, nB, D, nD, C, nC);
    }
    for (const end of [0, rings.length - 1]) { const r = rings[end], c = typeof color === 'function' ? color(Math.min(end, rings.length - 2), 0, n) : color, nz = V(0, 0, end ? 1 : -1), O = V(0, r[3] || 0, r[0]);
      if (r[1] > .02) for (let j = 0; j < n; j++) { const A = pt(r, j / n * TAU), B = pt(r, (j + 1) / n * TAU); end ? put(c, O, nz, A, nz, B, nz) : put(c, O, nz, B, nz, A, nz); } }
    for (const c in by) { const l = by[c], g = new THREE.BufferGeometry(), P = [], N = []; for (let i = 0; i < l.length; i += 2) { P.push(l[i].x, l[i].y, l[i].z); N.push(l[i + 1].x, l[i + 1].y, l[i + 1].z); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); this.add(g, +c, o); }
    return this;
  }
  strut(a, b, r, c, n = 6, o = {}) { const A = _b.set(...a).clone(), B = _c.set(...b).clone(), d = B.clone().sub(A), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q), M = A.add(B).multiplyScalar(.5); return this.cyl(r, r, L, n, c, { ...o, p: [M.x, M.y, M.z], r: [e.x, e.y, e.z] }); }
  build() {
    // corners shared by several triangles are stored once: tablets spend most of their time on vertices
    const g = new THREE.BufferGeometry(), { P, N, C } = this, n = P.length / 3, M = new Map(), at = new Array(n), ix = new Uint32Array(n), p = [], nn = [], c = [], own = [];
    for (let i = 0; i < n; i++) { const a = i * 3, b = i * 4, k = Math.round(P[a] * 500) + '_' + Math.round(P[a + 1] * 500) + '_' + Math.round(P[a + 2] * 500); let v = M.get(k); if (!v) M.set(k, (v = { x: 0, y: 0, z: 0, L: [] })); v.x += N[a]; v.y += N[a + 1]; v.z += N[a + 2];
      let j = v.L.find(q => Math.abs(nn[q * 3] - N[a]) + Math.abs(nn[q * 3 + 1] - N[a + 1]) + Math.abs(nn[q * 3 + 2] - N[a + 2]) < .004 && c[q * 4] === C[b] && c[q * 4 + 1] === C[b + 1] && c[q * 4 + 2] === C[b + 2] && c[q * 4 + 3] === C[b + 3]);
      if (j === undefined) { j = own.length; own.push(v); v.L.push(j); p.push(P[a], P[a + 1], P[a + 2]); nn.push(N[a], N[a + 1], N[a + 2]); c.push(C[b], C[b + 1], C[b + 2], C[b + 3]); } ix[i] = j; }
    const S = new Float32Array(p.length); own.forEach((v, i) => { const l = Math.hypot(v.x, v.y, v.z) || 1; S[i * 3] = v.x / l; S[i * 3 + 1] = v.y / l; S[i * 3 + 2] = v.z / l; });
    for (const [k, a, s] of [['position', p, 3], ['normal', nn, 3], ['aCol', c, 4], ['aS', S, 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); g.setIndex(new THREE.BufferAttribute(own.length < 65536 ? new Uint16Array(ix) : ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); this.P = this.N = this.C = null; return g;
  }
}
function mul(s, x, y, z) { if (!s) return [x, y, z]; const a = Array.isArray(s) ? s : [s, s, s]; return [a[0] * x, a[1] * y, a[2] * z]; }

export function inked(geometry, material, w = 2.6) {
  const m = new THREE.Mesh(geometry, material); if (w) { const o = new THREE.Mesh(geometry, outline(w)); o.name = 'ink'; m.add(o); } return m;
}
