import { clamp, damp, G } from './core.js';

// One input state fed by mouse, keyboard and touch. The last device used wins.
export const I = { sx: 0, sy: 0, fire: false, special: false, boost: false, device: 'mouse', mx: 0, my: 0, mouseIn: false, overUi: false, bot: null };
const Q = { fire: false, special: false }; // a press shorter than one frame still counts
const K = {}, M = { l: false, r: false, m: false, mt: 0 }, T = { stick: null, x: 0, y: 0, fire: false, special: false, boost: false }; const cb = {}; let ox = 0, oy = 0; // cursor offset taken at a menu change: steering starts neutral and blends back as the mouse moves
export const on = (n, f) => { cb[n] = f; }; const call = (n, ...a) => cb[n] && cb[n](...a);

export function clearInput(rearm = true) { for (const k in K) K[k] = false; M.l = M.r = M.m = false; T.fire = T.special = T.boost = false; T.x = T.y = 0; T.stick = null; Q.fire = Q.special = false; I.sx = I.sy = kx = ky = 0; I.fire = I.special = I.boost = false; if (rearm) { ox = I.mx; oy = I.my; } call('stick', 0, 0, false); }
const curve = v => { const a = Math.abs(v), dz = .07; if (a < dz) return 0; const t = clamp((a - dz) / (.92 - dz)); return Math.sign(v) * (t * .38 + t * t * .62); }; // gentle near centre, full deflection toward the edge
const flying = () => G.mode === 'mission' && (G.phase === 'play' || G.phase === 'count');

export function initInput(cv) {
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const nx = e.clientX / innerWidth * 2 - 1, ny = e.clientY / innerHeight * 2 - 1, mv = Math.hypot(nx - I.mx, ny - I.my), ol = Math.hypot(ox, oy); if (ol > 0) { const k = Math.max(0, 1 - mv * .75 / ol); ox *= k; oy *= k; } I.mx = nx; I.my = ny; I.mouseIn = true; I.overUi = !!(e.target.closest && e.target.closest('button,.panel')); if (I.device !== 'mouse' && (Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) { I.device = 'mouse'; call('device', 'mouse'); } });
  document.addEventListener('mouseleave', () => { I.mouseIn = false; });
  cv.addEventListener('mousedown', e => { e.preventDefault(); if (performance.now() - tTouch < 700) return; I.device = 'mouse'; call('device', 'mouse'); if (e.button === 0) M.l = Q.fire = true; if (e.button === 2) M.r = Q.special = true; if (e.button === 1) { M.m = true; M.mt = performance.now(); } call('gesture'); });
  addEventListener('mouseup', e => { if (e.button === 0) M.l = false; if (e.button === 2) M.r = false; if (e.button === 1 && M.m) { M.m = false; if (performance.now() - M.mt < 230 && flying()) call('roll', I.mx < 0 ? -1 : 1); } });
  addEventListener('contextmenu', e => e.preventDefault()); addEventListener('auxclick', e => e.button === 1 && e.preventDefault());
  let wt = 0; addEventListener('wheel', e => { if (G.mode === 'title' && !flying()) return; const n = performance.now(); if (n - wt < 130 || Math.abs(e.deltaY) < 2) return; wt = n; call('weapon', e.deltaY > 0 ? 1 : -1, true); }, { passive: true });
  const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'f', KeyX: 'x', ShiftLeft: 'b', ShiftRight: 'b' };
  addEventListener('keydown', e => { if (e.repeat && MAP[e.code]) { if (flying() || e.code === 'Space') e.preventDefault(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; call('gesture'); if (MAP[c]) { if (flying() || G.mode === 'range' || (G.mode === 'title' && c === 'Space' && !(document.activeElement && document.activeElement.tagName === 'BUTTON'))) { K[MAP[c]] = true; if (c === 'Space') Q.fire = true; if (c === 'KeyX') Q.special = true; e.preventDefault(); if (I.device !== 'keys' && c !== 'Space' && c !== 'KeyX' && !c.startsWith('Shift')) { I.device = 'keys'; call('device', 'keys'); } } } if (e.repeat) return;
    if (c === 'KeyC') call('weapon', 1, true); else if (/^Digit[1-4]$/.test(c)) call('digit', +c[5] - 1); else if (c === 'KeyQ') flying() && call('roll', -1); else if (c === 'KeyE') flying() && call('roll', 1); else if (c === 'KeyF') flying() && call('pursue'); else if (c === 'Escape' || c === 'KeyP') call('pause'); else if (c === 'KeyM') call('mute'); });
  addEventListener('keyup', e => { if (MAP[e.code]) K[MAP[e.code]] = false; });
  addEventListener('blur', () => { clearInput(); call('blur'); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); call('blur'); } });
}
let tTouch = -1e4;
export function initTouch(root) {
  const stick = root.querySelector('.stick'); let R = 58; const touch = () => { tTouch = performance.now(); if (I.device !== 'touch') { I.device = 'touch'; call('device', 'touch'); } call('gesture'); };
  addEventListener('touchstart', e => { tTouch = performance.now(); if (I.device !== 'touch') { I.device = 'touch'; call('device', 'touch'); } }, { passive: true });
  const zone = root.querySelector('.stickzone'); let bx = 0, by = 0; const mv = e => { let x = (e.clientX - bx) / R, y = (e.clientY - by) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } T.x = x; T.y = y; call('stick', x * R, y * R, true); };
  const grab = (e, el) => { e.preventDefault(); touch(); T.stick = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (_) {} stick.style.transform = ''; const r = stick.getBoundingClientRect(); R = r.width * .44; bx = r.left + r.width / 2; by = r.top + r.height / 2; if (Math.hypot(e.clientX - bx, e.clientY - by) > r.width * .62) { const w = r.width / 2, x = clamp(e.clientX, w * .8, innerWidth * .42), y = clamp(e.clientY, innerHeight * .3, innerHeight - w * .8); stick.style.transform = `translate(${x - bx}px,${y - by}px)`; bx = x; by = y; } mv(e); }; zone.addEventListener("pointerdown", e => grab(e, zone)); // a thumb landing away from the stick brings the stick to it
  const cv = document.getElementById('gl'); cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && I.device !== 'touch' && flying() && e.clientX < innerWidth * .42 && e.clientY > innerHeight * .38) grab(e, cv); }); // coming back from keys or mouse: the first touch already steers
  cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || G.mode !== 'title') return; e.preventDefault(); touch(); T.sky = e.pointerId; T.fire = Q.fire = true; }); addEventListener('touchend', () => call('gesture'), { passive: true }); // touching the hangar sky tests the guns
  addEventListener('pointermove', e => { if (e.pointerId === T.stick) mv(e); }); const end = e => { if (e.pointerId === T.sky) { T.sky = null; T.fire = false; } if (e.pointerId === T.stick) { stick.style.transform = ''; T.stick = null; T.x = T.y = 0; call('stick', 0, 0, false); } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(n, end);
  for (const [sel, key] of [['.tb-fire', 'fire'], ['.tb-spec', 'special'], ['.tb-boost', 'boost']]) { const b = root.querySelector(sel); b.addEventListener('pointerdown', e => { e.preventDefault(); touch(); T[key] = true; if (key in Q) Q[key] = true; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (_) {} }); const up = () => { T[key] = false; b.classList.remove('down'); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); }
  root.querySelector('.tb-roll').addEventListener('pointerdown', e => { e.preventDefault(); touch(); call('roll', T.x < 0 ? -1 : 1); }); root.querySelector('.tb-next').addEventListener('pointerdown', e => { e.preventDefault(); touch(); call('weapon', 1, true); });
}
let kx = 0, ky = 0;
export function pollInput(dt) {
  if (I.bot) { I.bot(I, dt); return; }
  kx = damp(kx, (K.r ? 1 : 0) - (K.l ? 1 : 0), 9, dt); ky = damp(ky, (K.u ? 1 : 0) - (K.d ? 1 : 0), 9, dt);
  let x = 0, y = 0; if (I.device === 'touch') { x = curve(T.x * 1.0); y = -curve(T.y); } else if (I.device === 'keys') { x = kx; y = ky; } else if (I.mouseIn && !I.overUi) { const asp = innerWidth / innerHeight; x = curve(clamp((I.mx - ox) * Math.max(1, asp * .62), -1, 1)); y = -curve(clamp(I.my - oy, -1, 1)); }
  I.sx = clamp(x, -1, 1); I.sy = clamp(y, -1, 1); I.fire = M.l || !!K.f || T.fire || Q.fire; I.special = M.r || !!K.x || T.special || Q.special; Q.fire = Q.special = false; I.boost = !!K.b || T.boost || (M.m && performance.now() - M.mt > 170);
}
export const setHold = (k, v) => { T[k] = v; if (v && k in Q) Q[k] = true; };
