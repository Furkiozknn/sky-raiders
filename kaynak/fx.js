import * as THREE from 'three';
import { U, SKY_GLSL, ink, outline, rgb } from './ink.js';
import { V, rnd, G, clamp, TAU, pick } from './core.js';
import { t as t_ } from './lang.js';

export const scene = new THREE.Scene();
const quad = new THREE.PlaneGeometry(2, 2);
const _v = V(), _w = V();
const inst = (n, attrs, base = quad) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); for (const a in attrs) { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * attrs[a]), attrs[a]); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, b); } g.instanceCount = 0; return g; };
const flush = (g, n, names) => { g.instanceCount = n; for (const k of names) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };

// ---------- inked puffs: smoke, fire, splash, burst stars, rings ----------
const PN = 640, puffs = []; for (let i = 0; i < PN; i++) puffs.push({ on: false, p: V(), v: V(), t: 0, life: 1, s0: 1, s1: 1, c: rgb(0xffffff), k: 0, rot: 0, vr: 0, seed: 0, g: 0, drag: 0 });
let pi = 0;
const pGeo = inst(PN, { iA: 4, iB: 4, iC: 4 });
const pMat = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: `
attribute vec4 iA,iB,iC; varying vec2 vU; varying vec4 vB,vC; varying vec3 vD; varying vec2 vS; uniform vec3 uSun;
void main(){ vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vU=position.xy; vB=iB; vC=iC; vS=vec2(dot(uSun,r),dot(uSun,u));
 float c=cos(iC.x),s=sin(iC.x); vec2 q=mat2(c,s,-s,c)*position.xy; vS=mat2(c,-s,s,c)*vS; float nr=smoothstep(3.,20.+iA.w,distance(iA.xyz,cameraPosition)); vec3 w=iA.xyz+(r*q.x+u*q.y)*iA.w*nr; vD=w-cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: `
varying vec2 vU; varying vec4 vB,vC; varying vec3 vD; varying vec2 vS; uniform sampler2D uNoise; uniform vec3 uLit,uShd; uniform float uFog; ${SKY_GLSL}
void main(){ float r=length(vU); if(r>1.) discard; float age=vC.y,k=vB.a; vec3 I=vec3(.125,.1,.145),c;
 if(k<.5||(k>2.5&&k<3.5)){ float n=texture2D(uNoise,vU*.17+vC.zw).r; float e=.95-(1.-n)*.62; if(r>e||n<age*1.25-.42) discard; float rim=smoothstep(e-.1,e-.07,r)+(1.-smoothstep(.0,.05,n-(age*1.25-.42)))*step(.35,age);
   float b=smoothstep(-.05,.05,dot(vU,normalize(vS+1e-4))-.02+(n-.5)*.8); c=vB.rgb*mix(uShd,uLit,.25+.75*b); c=mix(c,I,clamp(rim,0.,1.)*(k<1.?.85:.45)); c+=uFlash*.3; }
 else if(k<1.5){ float n=texture2D(uNoise,vU*.2+vC.zw).g; float e=.95-(1.-n)*.7; if(r>e||n<age*1.2-.35) discard; float h=(1.-r)*1.3+(n-.5)*.9-age*.85; c=h>.55?vec3(1.,.97,.8):h>.18?vec3(1.,.76,.14):h>-.2?vB.rgb:vB.rgb*.45; c=mix(c,I,smoothstep(e-.08,e-.05,r)*.85*step(.15,age)); }
 else if(k<2.5){ float a=atan(vU.y,vU.x)/6.2832+vC.z; float s=.42+.55*abs(fract(a*9.)-.5)*2.*(.7+.3*sin(floor(a*9.)*7.)); if(r>s) discard; c=r>s-.09?I:r>s*.62?vB.rgb:vec3(1.,.97,.82); }
 else { float w=.13*(1.-age); if(abs(r-.86)>w) discard; c=mix(vB.rgb,vec3(1.,.98,.9),.5); }
 float d=length(vD); c=mix(c,skyGrad(normalize(vec3(vD.x,max(vD.y,0.)+.025*d,vD.z))),(1.-exp(-d*uFog))*.9); gl_FragColor=vec4(c,1.); }` });
const pMesh = new THREE.Mesh(pGeo, pMat); pMesh.frustumCulled = false; scene.add(pMesh);
export const SMOKE = 0, FIRE = 1, STAR = 2, SPLASH = 3, RING = 4;
export function puff(k, p, v, life, s0, s1, color, g = 0, drag = 1.2) {
  const o = puffs[pi]; pi = (pi + 1) % PN; o.on = true; o.p.copy(p); v ? o.v.copy(v) : o.v.set(0, 0, 0); o.t = 0; o.life = life; o.s0 = s0; o.s1 = s1; o.c = rgb(color); o.k = k; o.rot = k === RING ? 0 : rnd(TAU); o.vr = k === STAR ? 0 : rnd(-1, 1); o.seed = rnd(1); o.g = g; o.drag = drag; return o;
}

// ---------- beams: tracers, arcs, cables, sparks ----------
const BN = 900, bGeo = inst(BN, { iA: 3, iB: 3, iC: 4, iW: 2 }); let bn = 0;
const bMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...U }, vertexShader: `
attribute vec3 iA,iB; attribute vec4 iC; attribute vec2 iW; varying vec2 vU; varying vec4 vC; varying float vK;
void main(){ float t=position.x*.5+.5; vec3 p=mix(iA,iB,t),d=normalize(iB-iA+1e-5),e=cameraPosition-p; float dist=length(e); vec3 s=normalize(cross(d,e)+1e-6); float w=max(iW.x,dist*.0013*step(.01,iW.x)); vU=vec2(t,position.y); vC=iC; vK=iW.y; gl_Position=projectionMatrix*viewMatrix*vec4(p+s*position.y*w,1.); }`, fragmentShader: `
varying vec2 vU; varying vec4 vC; varying float vK;
void main(){ float y=abs(vU.y); if(vK<.5){ float tp=smoothstep(0.,.75,vU.x); if(y>tp) discard; vec3 c=mix(vec3(1.,.99,.88),vC.rgb,smoothstep(.3,.45,y)); gl_FragColor=vec4(c,vC.a*(1.-smoothstep(.85,1.,y))); }
 else if(vK<1.5){ vec3 c=mix(vec3(.96,1.,1.),vC.rgb,smoothstep(.2,.5,y)); gl_FragColor=vec4(c,vC.a*(1.-smoothstep(.55,1.,y))); }
 else gl_FragColor=vec4(vC.rgb,vC.a); }` });
const bMesh = new THREE.Mesh(bGeo, bMat); bMesh.frustumCulled = false; bMesh.renderOrder = 6; scene.add(bMesh);
export function beam(a, b, w, color, alpha = 1, kind = 0) { // kind 0 tracer (b = head), 1 energy, 2 solid
  if (bn >= BN) return; const i = bn++, A = bGeo.attributes, c = color.isColor ? color : rgb(color); A.iA.setXYZ(i, a.x, a.y, a.z); A.iB.setXYZ(i, b.x, b.y, b.z); A.iC.setXYZW(i, c.r, c.g, c.b, alpha); A.iW.setXY(i, w, kind);
}
const _a = V(), _b = V(), _d = V();
export function bolt(a, b, w, color, jag = .09, alpha = 1) { // jagged electric arc, redrawn every frame
  const L = a.distanceTo(b), n = clamp(Math.round(L / 9), 4, 16); _a.copy(a);
  for (let i = 1; i <= n; i++) { _b.lerpVectors(a, b, i / n); if (i < n) _b.add(_d.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(L * jag * 2)); beam(_a, _b, w * 2.6, color, alpha * .38, 1); beam(_a, _b, w, color, alpha, 1); if (i < n && Math.random() < .22) { _d.copy(_b).add(_w.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(L * jag * 3)); beam(_b, _d, w * .6, color, alpha * .8, 1); } _a.copy(_b); }
}
const arcs = [];
export function arc(from, to, t, w = .5, color = 0x58D6FF) { arcs.push({ from, to, a: V().copy(from), b: V().copy(to), t, t0: t, w, color }); }

// ---------- sparks ----------
const SN = 220, sparks = []; for (let i = 0; i < SN; i++) sparks.push({ t: 0, life: 1, p: V(), v: V(), c: rgb(0xFFBF20), w: .1 }); let si = 0;
export function spark(p, dir, n, speed, color = 0xFFBF20, life = .45, w = .1) { for (let i = 0; i < n; i++) { const s = sparks[si]; si = (si + 1) % SN; s.p.copy(p); s.v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(speed * .7); if (dir) s.v.addScaledVector(dir, speed * rnd(.3, 1)); s.t = s.life = life * rnd(.5, 1.2); s.c = rgb(color); s.w = w; } }

// ---------- glows ----------
const GN = 420, gGeo = inst(GN, { iA: 4, iC: 4 }); let gn = 0;
const gMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U }, vertexShader: `
attribute vec4 iA,iC; varying vec2 vU; varying vec4 vC; void main(){ vU=position.xy; vC=iC; vec4 v=viewMatrix*vec4(iA.xyz,1.); float s=max(iA.w,-v.z*.0035); v.xy+=position.xy*s; v.z+=iA.w*.3; gl_Position=projectionMatrix*v; }`, fragmentShader: `
varying vec2 vU; varying vec4 vC; void main(){ float r=length(vU); if(r>1.) discard; float k=pow(1.-r,2.2)*.8+smoothstep(.3,.18,r)*.8; gl_FragColor=vec4(vC.rgb*k*vC.a+vec3(smoothstep(.2,.1,r))*vC.a*.6,1.); }` });
const gMesh = new THREE.Mesh(gGeo, gMat); gMesh.frustumCulled = false; gMesh.renderOrder = 7; scene.add(gMesh);
export function glow(p, size, color, a = 1) { if (gn >= GN) return; const i = gn++, c = color.isColor ? color : rgb(color), A = gGeo.attributes; A.iA.setXYZW(i, p.x, p.y, p.z, size); A.iC.setXYZW(i, c.r, c.g, c.b, a); }

// ---------- debris: real model parts with inherited motion ----------
const DN = 64, debris = [], dMat = ink({ panel: 1.2, chip: .1 }); dMat.uniforms.uChar.value = .35;
for (let i = 0; i < DN; i++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), dMat), o = new THREE.Mesh(m.geometry, outline(2.6)); m.add(o); m.visible = false; m.matrixAutoUpdate = true; scene.add(m); debris.push({ on: false, m, o, v: V(), w: V(), t: 0, fire: 0, r: 1, big: 0, em: 0 }); } let di = 0;
const _q = new THREE.Quaternion(), _dq = new THREE.Quaternion();
export function shed(mesh, vel, kick = 14, o = {}) { // copies a live mesh into the debris pool
  let d = null; for (let i = 0; i < DN; i++) { const c = debris[(di + i) % DN]; if (!c.big || !c.on) { d = c; di = (di + i + 1) % DN; break; } } if (!d) return null;
  mesh.updateWorldMatrix(true, false); d.m.geometry = d.o.geometry = mesh.geometry; mesh.matrixWorld.decompose(d.m.position, d.m.quaternion, d.m.scale); d.v.copy(vel).add(_v.set(rnd(-1, 1), rnd(-.4, 1), rnd(-1, 1)).multiplyScalar(kick)); d.w.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(o.spin === undefined ? 7 : o.spin); d.t = o.life || rnd(4, 6); d.fire = o.fire === undefined ? (Math.random() < .6 ? 1 : 0) : o.fire; d.r = o.r || 2; d.big = o.big || 0; d.em = 0; d.on = true; d.m.visible = true; return d;
}
export const SCRAP = {}; // filled by world.js with small loose shards
export function shards(p, vel, n, kick = 26, s = 1) { for (let i = 0; i < n; i++) { const d = debris[di]; di = (di + 1) % DN; if (d.big && d.on) continue; d.m.geometry = d.o.geometry = pick(SCRAP.list); d.m.position.copy(p); d.m.quaternion.random(); d.m.scale.setScalar(rnd(.6, 1.5) * s); d.v.copy(vel).multiplyScalar(.7).add(_v.set(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).multiplyScalar(kick)); d.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); d.t = rnd(1.4, 3); d.fire = i % 3 ? 0 : 1; d.r = .6 * s; d.big = 0; d.on = true; d.m.visible = true; } }

// ---------- comic words ----------
const WORDS = { 'BLAM!': [0xFFBF20, 0xEF3618], 'KRAK!': [0xFFF1D1, 0xEF3618], 'BOOM!': [0xFFBF20, 0xEF3618], 'WHAM!': [0xEF3618, 0xFFF1D1], 'ZZAP!': [0x58D6FF, 0xFFF1D1], 'SNAP!': [0xFFF1D1, 0x1FA79C], 'CLANG!': [0xFFBF20, 0x201A25], 'KA-BOOM!': [0xEF3618, 0xFFBF20] };
const wTex = {}, words = []; const hexs = h => '#' + h.toString(16).padStart(6, '0');
function wordTex(w) { const s = t_(w); if (wTex[s]) return wTex[s]; const c = document.createElement('canvas'); c.width = 320; c.height = 192; const x = c.getContext('2d'), [f, b] = WORDS[w]; x.translate(160, 96); x.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = i % 2 ? .62 : .96 - (i % 4) * .04; x.lineTo(Math.cos(a) * 156 * r, Math.sin(a) * 92 * r); } x.closePath(); x.fillStyle = hexs(b); x.fill(); x.lineWidth = 7; x.strokeStyle = '#201A25'; x.stroke(); x.transform(1, -.12, -.18, 1, 0, 0); x.font = `${s.length > 6 ? 54 : 74}px SRAnton, Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 15; x.strokeText(s, 0, 4); x.fillStyle = hexs(f); x.fillText(s, 0, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return (wTex[s] = t); }
for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { m: { value: null }, s: { value: 1 }, a: { value: 1 }, r: { value: 0 } }, vertexShader: 'uniform float s,r; varying vec2 vU; void main(){ vU=uv; vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.); vec2 p=position.xy*vec2(1.65,1.); p=mat2(cos(r),sin(r),-sin(r),cos(r))*p; v.xy+=p*s*clamp(-v.z,30.,420.)*.062; gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform sampler2D m; uniform float a; varying vec2 vU; void main(){ gl_FragColor=texture2D(m,vU)*vec4(1.,1.,1.,a); }' })); m.visible = false; m.renderOrder = 9; m.frustumCulled = false; scene.add(m); words.push({ m, t: 0, v: V() }); } let wi = 0, wordGap = 0;
export function word(w, p, scale = 1) { if (wordGap > 0) return; wordGap = .28; const o = words[wi]; wi = (wi + 1) % words.length; const u = o.m.material.uniforms; u.m.value = wordTex(w); u.r.value = rnd(-.22, .22); o.s = scale; o.t = .55; o.m.position.copy(p); o.m.visible = true; }

// ---------- composite effects ----------
export function explode(p, size = 1, vel = null, o = {}) {
  puff(STAR, p, vel, .13, 7 * size, 13 * size, 0xFFBF20, 0, 0); if (size > .5) puff(RING, p, null, .38, 4 * size, 22 * size, 0xFFF1D1, 0, 0);
  const n = Math.round(clamp(6 * size, 3, 16)); for (let i = 0; i < n; i++) { _v.set(rnd(-1, 1), rnd(-.7, 1), rnd(-1, 1)).multiplyScalar(17 * size); if (vel) _v.addScaledVector(vel, .4); _w.copy(p).addScaledVector(_v, .06); puff(FIRE, _w, _v, rnd(.45, .85), 2.4 * size, 5.6 * size, 0xEF5A18, 0, 2.6); if (i % 2 === 0) { _v.multiplyScalar(.7); _v.y += 5; puff(SMOKE, _w, _v, rnd(1.2, 2.4), 2.6 * size, 7.5 * size, 0x4a4149, -3, 1.6); } }
  spark(p, null, Math.round(8 * Math.min(size, 2)), 52, 0xFFBF20, .6, .13 * Math.max(1, size * .7));
}
export function splash(p, s = 1) { _w.set(p.x, .5, p.z); puff(RING, _w, null, .5, 2 * s, 12 * s, 0xFFFFFF, 0, 0); for (let i = 0; i < 7 * Math.min(2.2, s); i++) puff(SPLASH, _w, _v.set(rnd(-8, 8) * s, rnd(14, 34) * Math.sqrt(s), rnd(-8, 8) * s), rnd(.7, 1.3), 1.6 * s, 4.2 * s, 0xE6FBF5, 32, .5); }

let em = 0;
export function updateFx(dt, onSea) {
  wordGap -= dt;
  for (const o of puffs) if (o.on) { o.t += dt; if (o.t >= o.life) { o.on = false; continue; } const k = Math.exp(-o.drag * dt); o.v.multiplyScalar(k); o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); o.rot += o.vr * dt; }
  for (const s of sparks) if (s.t > 0) { s.t -= dt; s.v.y -= 38 * dt; s.p.addScaledVector(s.v, dt); }
  for (const w of words) if (w.t > 0) { w.t -= dt; const u = w.m.material.uniforms, a = 1 - w.t / .55; u.s.value = w.s * (a < .18 ? .5 + a / .18 * .72 : 1.22 - Math.min(.22, (a - .18))); u.a.value = clamp(w.t / .16); if (w.t <= 0) w.m.visible = false; }
  em += dt; const emit = em > .07; if (emit) em = 0;
  for (const d of debris) if (d.on) {
    d.t -= dt; d.v.y -= (d.big ? 13 : 24) * dt; d.v.multiplyScalar(1 - (d.big ? .05 : .25) * dt); d.m.position.addScaledVector(d.v, dt); const a = d.w.length() * dt; if (a > 0) { _dq.setFromAxisAngle(_v.copy(d.w).normalize(), a); d.m.quaternion.premultiply(_dq); }
    if (emit && d.fire) { puff(Math.random() < .5 ? FIRE : SMOKE, d.m.position, _v.copy(d.v).multiplyScalar(.2), d.big ? 1.6 : .75, d.r * .8, d.r * (d.big ? 2.4 : 1.8), Math.random() < .5 ? 0xEF5A18 : 0x51474f, -2, 1); }
    if (d.m.position.y < 0) { splash(d.m.position, clamp(d.r * .55, .4, 5)); if (onSea) onSea(d); d.on = false; d.m.visible = false; } else if (d.t <= 0 && !d.big) { d.on = false; d.m.visible = false; }
  }
  for (let i = arcs.length - 1; i >= 0; i--) { arcs[i].t -= dt; if (arcs[i].t <= 0) arcs.splice(i, 1); }
}
export function clearFx() { for (const o of puffs) o.on = false; for (const s of sparks) s.t = 0; for (const d of debris) { d.on = false; d.m.visible = false; } arcs.length = 0; for (const w of words) { w.t = 0; w.m.visible = false; } }
export function beginDraw() { bn = 0; gn = 0; }
export function endDraw(cam) { // upload instance buffers once per rendered frame
  for (const a of arcs) { // a bolt fired from our own plane rides along with it, otherwise its start is left hanging behind the camera
    if (a.own === undefined && (a.own = a.color === 0x58D6FF && a.from.distanceTo(cam.position) < 30)) cam.worldToLocal(a.a.copy(a.from));
    bolt(a.own ? cam.localToWorld(_v.copy(a.a)) : a.from, a.to, a.w * (.5 + a.t / a.t0 * .5), a.color, .07, clamp(a.t / a.t0 * 2));
  }
  for (const s of sparks) if (s.t > 0) { _a.copy(s.p).addScaledVector(s.v, -.035); beam(_a, s.p, s.w, s.c, clamp(s.t * 4), 0); }
  let n = 0; const A = pGeo.attributes; for (const o of puffs) if (o.on) { const k = o.t / o.life, e = 1 - (1 - k) * (1 - k); A.iA.setXYZW(n, o.p.x, o.p.y, o.p.z, o.s0 + (o.s1 - o.s0) * e); A.iB.setXYZW(n, o.c.r, o.c.g, o.c.b, o.k); A.iC.setXYZW(n, o.rot, k, o.seed, o.seed * 3.7 % 1); n++; }
  flush(pGeo, n, ['iA', 'iB', 'iC']); flush(bGeo, bn, ['iA', 'iB', 'iC', 'iW']); flush(gGeo, gn, ['iA', 'iC']);
}
export const fxCount = () => ({ puffs: puffs.filter(o => o.on).length, beams: bn, debris: debris.filter(d => d.on).length });
