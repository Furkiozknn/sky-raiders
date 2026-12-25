import * as THREE from 'three';
import { U } from './ink.js';
import { G, V, clamp, damp, lerp, smooth, wrapPi, fwdOf, loadSave, save, R, rng, starCount } from './core.js';
import { t, missing } from './lang.js';
import { scene, beginDraw, endDraw, updateFx, fxCount } from './fx.js';
import { buildWorld, updateWorld, renderReflection, reflection, weather, jaw, sdf, near, freighter, gates, GATES, flakSites } from './world.js';
import * as Game from './game.js';
import { P, step, draw, doRoll } from './game.js';
import { I, initInput, initTouch, pollInput, clearInput } from './input.js';
import * as Ui from './ui.js';
import { listen, engineUpdate, sfx, audio, audioReady } from './audio.js';

const cv = document.getElementById('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', stencil: false }); } catch (e) { loadSave(); document.getElementById('boot').textContent = t('Sky Raiders needs WebGL 2. Turn on hardware acceleration and reload.'); throw e; }
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = true;
const cam = new THREE.PerspectiveCamera(58, 1, .5, 9000); const mq = matchMedia('(prefers-reduced-motion: reduce)'); const setRM = () => { G.reduced = mq.matches; }; setRM(); mq.addEventListener && mq.addEventListener('change', setRM);

// ---------- adaptive resolution ----------
const q = { scale: matchMedia('(pointer: coarse)').matches ? .8 : 1, max: 1, min: .5, acc: 0, n: 0, hold: 0, cap: 9, ms: 16.7, quick: 6 }; // the first checks come sooner, so a slow device settles while still in the hangar
function resize() { const w = innerWidth, h = innerHeight; q.max = Math.min(devicePixelRatio || 1, 1.5); q.min = Math.min(.55, q.max); q.scale = clamp(q.scale, q.min, q.max); renderer.setPixelRatio(q.scale); renderer.setSize(w, h, false); cam.aspect = w / h; U.uRes.value.set(w * q.scale, h * q.scale); const k = Math.min(w, h * 1.6) / 1280; U.uPx.value = clamp(q.scale * clamp(k, .55, 1.6), .5, 2.4); U.uDot.value = Math.max(3.4, 5.2 * q.scale * clamp(k, .7, 1.6)); Ui.resizeUi(); }
function adapt(ms) { if (ms > 120) return; q.acc += ms; q.n++; if (q.n < (q.quick > 0 ? 18 : 45)) return; q.quick--; const m = (q.ms = q.acc / q.n); q.acc = q.n = 0; q.hold--; if (m > 21 && q.scale > q.min) { q.cap = q.scale * .97; q.scale = Math.max(q.min, q.scale * clamp(17.5 / m, .72, .92)); q.hold = 6; resize(); } else if (m > 21 && q.scale <= q.min + .01) { if (reflection.every < 4) reflection.every = 4; else if (m > 26) reflection.want = false; } else if (m < 17.6 && q.hold < 0 && q.scale < Math.min(q.max, q.cap)) { q.scale = Math.min(q.max, q.scale * 1.06); q.hold = 4; resize(); } if (q.hold < -40) q.cap = 9; }

// ---------- cameras ----------
const cp = V(), look = V(), dir = V(), vel = V(), last = V(), tmp = V(); let cy = 0, cpi = 0, croll = 0, fov = 58, titleT = 0; const LIGHT_T = V(-.75, .75, -.8), SUN_T = V(.79, .185, .616);
function camera(dt) {
  const portrait = cam.aspect < 1; if (cam.view && cam.view.enabled && G.mode !== 'title' && G.mode !== 'range') cam.clearViewOffset();
  if (G.mode === 'title') { titleT += dt; const s = [1, .96, 1.14][P.plane], sw = G.reduced ? 0 : Math.sin(titleT * .24) * .14, a = -.66 + sw, D = (portrait ? 21 : 13.6) * s; look.set(-.1, 24.6, -.9); cp.set(look.x + Math.sin(a) * D, 25.9 + Math.sin(titleT * .3) * .25, look.z - Math.cos(a) * D); cam.position.copy(cp); cam.up.set(0, 1, 0); cam.lookAt(look); fov = 40; const w = innerWidth, h = innerHeight; if (portrait) cam.setViewOffset(w, h, 0, h * .035, w, h); else cam.setViewOffset(w, h, -w * .205, h * .105, w, h); }
  else if (G.mode === 'range') { look.copy(P.pos).add(tmp.set(3, 1, -60)); cam.position.copy(P.pos).add(tmp.set(portrait ? 0 : 8, 6, 19)); cam.up.set(0, 1, 0); cam.lookAt(look); fov = portrait ? 74 : 56; const w = innerWidth, h = innerHeight; if (portrait) cam.setViewOffset(w, h, 0, h * .22, w, h); else cam.setViewOffset(w, h, -w * .24, 0, w, h); if (!G.reduced && G.shake > 0) cam.position.y += (Math.random() - .5) * G.shake * .3; }
  else {
    const ph = G.phase, dist = [16.5, 16, 20][P.plane] * (portrait ? 1.5 : 1); if (G.camSnap) { cy = P.yaw; cpi = P.pitch; croll = 0; }
    if (P.alive) { cy = wrapPi(cy + wrapPi(P.yaw - cy) * (1 - Math.exp(-6.5 * dt))); cpi = damp(cpi, P.pitch, 6.5, dt); const intro = ph === 'count' && !G.reduced ? 1 - smooth(0, 1, (3 - G.count + 1 - clamp(G.cT / .75)) / 2.7) : 0; const ya = cy + intro * 2.5; fwdOf(ya, cpi * .92, dir); cp.copy(P.pos).addScaledVector(dir, -(dist - intro * 3)); cp.y += 3.5 - intro * 1; const lag = clamp((P.speed - PLANE_SPD()) / 70, -.4, 1) * (G.reduced ? .6 : 2.4); cp.addScaledVector(dir, -lag); if (G.camSnap) cam.position.copy(cp); else { cam.position.add(tmp.copy(P.vel).multiplyScalar(dt)); cam.position.lerp(cp, 1 - Math.exp(-(ph === 'count' ? 20 : 11) * dt)); } fwdOf(P.yaw, P.pitch, tmp); look.copy(P.pos).addScaledVector(tmp, 56 * (1 - intro) ** 4 + 1); look.y += 1.2; croll = damp(croll, (P.bank || 0) * (G.reduced ? 0 : .26), 5, dt); }
    else { cam.position.addScaledVector(last.copy(P.vel).multiplyScalar(.25), dt); cam.position.y += dt * 5; look.lerp(P.pos, 1 - Math.exp(-3 * dt)); croll = damp(croll, 0, 4, dt); }
    const s = sdf(cam.position, 6); if (s < 3 && near.g) cam.position.addScaledVector(near.n, 3 - s); if (cam.position.y < 2.4) cam.position.y = 2.4; cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(croll); if (!G.reduced && G.shake > .01) { const k = G.shake * G.shake * .034, t = G.t * 47; cam.rotateX(Math.sin(t) * k); cam.rotateY(Math.sin(t * 1.27 + 2) * k); cam.rotateZ(Math.sin(t * .83 + 1) * k * .8); } fov = damp(fov, (portrait ? 74 : 60) + (P.boosting ? (G.reduced ? 2 : 11) : 0), 4, dt); G.camSnap = false;
  }
  if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
}
const PLANE_SPD = () => Game.stat().speed;

// ---------- main loop ----------
let prev = 0, frames = 0, simT = 0; const MAXSTEP = 1 / 90;
export function simulate(dt) { const n = Math.max(1, Math.ceil(dt / MAXSTEP - 1e-6)), h = dt / n; for (let i = 0; i < n; i++) step(h); simT += dt; return h; }
function frame(now) {
  requestAnimationFrame(frame); const raw = now - prev; prev = now; if (document.hidden || hold.on) return; const dt = clamp(raw / 1000, .001, .1); adapt(raw); render(dt, true);
}
const hold = { on: false };
function render(dt, sim) {
  U.uTime.value += dt; const run = !(G.paused || G.phase === 'upgrade'), sd = run ? dt : 0; if (sim) { pollInput(dt); if (run) { simulate(dt); updateFx(dt); } }
  beginDraw(); camera(run ? dt : 0); vel.copy(P.vel); if (G.mode !== 'mission') vel.set(0, 0, 0); updateWorld(sd || dt * .2, cam, vel, G.mode === 'title' ? LIGHT_T : null, G.mode === 'title' ? SUN_T : null); draw(sd, cam); endDraw(cam); Ui.hud(dt, cam); listen(cam);
  const spn = P.view && P.view.def.gat ? P.view.gat : 0; engineUpdate(dt, { plane: P.plane, spd: G.mode === 'mission' ? clamp((P.speed - 60) / 120) : .05, load: Math.min(1, Math.abs(P.wy || 0) + Math.abs(P.wp || 0)), boost: P.boosting, on: P.alive && run && (G.mode !== 'mission' || G.phase !== 'over' || G.overT > 0), spin: spn, flame: P.flame > 0 && P.alive });
  renderReflection(renderer, cam); renderer.render(scene, cam); frames++;
}

loadSave(); Ui.setRoll(doRoll); weather.onThunder = () => setTimeout(() => sfx('thunder', null, .7, .9), 500); buildWorld(); initInput(cv); initTouch(document.getElementById('touch')); Ui.initUi(); addEventListener('resize', resize); if (matchMedia('(pointer: coarse)').matches) { I.device = 'touch'; document.body.classList.add('touch'); } resize(); Ui.toTitle(); G.skySnap = true; [0, 1, 2].forEach(i => { if (i !== save.set.plane) { Game.setPlane(i); } }); Game.setPlane(save.set.plane);
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); Ui.setPaused(true); }); renderer.compile(scene, cam); render(1 / 60, false); document.getElementById('boot').remove(); requestAnimationFrame(t => { prev = t; frame(t); });

// ---------- automated checks: only reachable with #test in the address ----------
if (location.hash === '#test') {
  const AS = { x: 0, y: 0 }; const pilot = (o = {}) => { let sT = 0; return (I, dt) => { // flies through the same inputs a player has
    I.fire = I.special = I.boost = false; I.sx = I.sy = 0; if (!P.alive || G.phase !== 'play' || o.idle) return; const T = (G.run.pursue && G.run.pursue()) || P.tgt; Game.autoSteer(T, AS); I.sx = AS.x * (o.skill || 1); I.sy = AS.y * (o.skill || 1); const t = P.tgt; if (t && !t.dead) { const l = t.pos.distanceTo(P.pos), al = tmp.copy(t.pos).sub(P.pos).dot(P.fwd) / l; I.fire = !o.nogun && l < 600 && al > .985 && !P.over && P.heat < 92; sT -= dt; if (!o.nospec && sT <= 0 && P.alive) { const sh = t.links && t.links.some(q => !q.dead); const order = o.spec !== undefined ? [o.spec] : [0, 1, 3, 2]; for (const i of order) if (P.cds[i] <= 0 && !sh && ((i === 0 && l < 560 && al > .9) || (i === 1 && l < 400 && al > .93) || (i === 2 && l < 135 && al > .95) || (i === 3 && l < 330 && al > .994))) { P.sel = i; P.held = false; I.special = true; sT = .5; break; } } if (P.ext) I.fire = false; I.boost = l > 420 && al > .9 && P.boost > .3; } if (G.mission === 1) I.boost = P.boost > .2 && Math.abs(I.sx) < .5 && Math.abs(I.sy) < .5; for (const e of G.enemies) if (e.st === 'charge' && e.pos.distanceTo(P.pos) < 170 && !o.noroll) doRoll(Math.random() < .5 ? -1 : 1); if (P.hurtT < .1 && !o.noroll && R.f() < .05) doRoll(R.f() < .5 ? -1 : 1); }; };
  window.SR = { missing, t, THREE, fxStep: updateFx, G, P, I, Game, Ui, save, scene, cam, renderer, q, audio, audioReady, jaw, freighter, gates, GATES, flakSites, sdf, near, U, fxCount, reflection, hold, pilot, clearInput, stars: starCount, simulate, get frames() { return frames; }, seed(n) { R.f = rng(n); }, shot(dt = 1 / 60) { render(dt, false); },
    advance(sec, h = 1 / 60, each) { for (let t = 0; t < sec; t += h) { if (G.paused) break; pollInput(h); if (G.phase !== 'upgrade') { simulate(h); updateFx(h); } if (each && each() === false) return false; } return true; },
    fly(m, d, plane, o = {}) { save.set.mission = m; save.set.diff = d; save.set.plane = plane; hold.on = true; if (o.seed) R.f = rng(o.seed); Ui.takeOff(); I.bot = pilot(o); let t = 0, up = 0, maxE = 0, bad = null, tl = [], lt = ''; const lim = o.limit || 300, UPS = [['bore', 'belt', 'scatter'], ['arc', 'blast', 'frost']]; while (t < lim && G.phase !== 'over') { pollInput(1 / 60); if (G.phase === 'upgrade') { const L = UPS[G.offer - 1]; document.querySelectorAll('#up button')[o.up ? o.up[G.offer - 1] : up % 3].click(); up++; continue; } simulate(1 / 60); updateFx(1 / 60); t += 1 / 60; let c = 0; for (const e of G.enemies) if (!e.dead) c++; maxE = Math.max(maxE, c); const ob = String(G.run.obj().t); if (ob !== lt) { lt = ob; tl.push(ob + '@' + G.time.toFixed(0)); } if (!bad && !isFinite(P.pos.x + P.pos.y + P.yaw)) bad = 'NaN'; } I.bot = null; const r = G.result && G.phase === 'over' ? { win: G.result.win, why: G.result.why, time: +G.time.toFixed(1), score: G.result.score, lost: G.lost, medals: G.result.medals.join(''), cargo: G.result.cargo } : { win: null, why: 'limit', phase: G.phase, time: +G.time.toFixed(1), obj: G.run.obj() }; return { m, d, plane, ...r, ups: P.t1 + '+' + P.t2, maxE, bad, tl: tl.join(' | '), st: G.stats }; } };
}
