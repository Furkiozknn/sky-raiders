import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const R = { f: Math.random };
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = (a = 1, b) => (b === undefined ? R.f() * a : a + R.f() * (b - a));
export const pick = a => a[(R.f() * a.length) | 0];
export const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const reduced = () => G.reduced;

// forward/right helpers for yaw-pitch-roll frames (YXZ, nose = -Z)
export function fwdOf(yaw, pitch, out) { const c = Math.cos(pitch); return out.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c); }
export const yawOf = d => Math.atan2(-d.x, -d.z);
export const pitchOf = d => Math.atan2(d.y, Math.hypot(d.x, d.z));

// Shared run state. Everything that more than one module needs lives here.
export const G = {
  mode: 'title', phase: '', t: 0, reduced: false,
  diff: 1, mission: 0, score: 0, combo: 1, comboT: 0,
  player: null, enemies: [], targets: [], groups: [],
  sky: 'day', skyAuto: 'day', skyOverride: '', shake: 0, slow: 1,
};

export const DIFFS = [
  { name: 'ROOKIE', lives: 3, on: Infinity, off: 0, cap: 5, dmg: .5, hp: .8, slots: 1, aim: .55, wave: 3, assist: 1, flak: .5, gate: 6.5, guard: .95, wreck: 76 },
  { name: 'RAIDER', lives: 3, on: 4, off: 3, cap: 7, dmg: .8, hp: 1, slots: 2, aim: .8, wave: 4, assist: .7, flak: .8, gate: 5, guard: .65, wreck: 62 },
  { name: 'ACE', lives: 2, on: 2.5, off: 4, cap: 9, dmg: 1.1, hp: 1.12, slots: 3, aim: 1, wave: 5, assist: .45, flak: 1, gate: 4.2, guard: .35, wreck: 50 },
];

export const PLANES = [
  { id: 'jackal', name: 'RED JACKAL', role: 'ALL-ROUND FIGHTER', gun: 'TWIN HEAVY MGs', armor: 110, speed: 104, boost: 172, turn: 1.25, turnP: 1.1, agil: 5.2, rate: 12, dmg: 11, heat: 2.7, spread: .0055, recoil: .16, muzzle: 640, bars: [.7, .7, .7] },
  { id: 'yellow', name: 'YELLOWJACKET', role: 'AGILE INTERCEPTOR', gun: 'SIX-BARREL GATLING', armor: 84, speed: 112, boost: 186, turn: 1.62, turnP: 1.38, agil: 7.4, rate: 25, dmg: 5.4, heat: 1.35, spread: .009, recoil: .07, muzzle: 660, bars: [.95, .5, .62] },
  { id: 'tusk', name: 'IRON TUSK', role: 'HEAVY GUNSHIP', gun: 'TWIN CANNONS', armor: 152, speed: 90, boost: 150, turn: 1.0, turnP: .9, agil: 3.7, rate: 4.4, dmg: 33, heat: 6.8, spread: .0035, recoil: .42, muzzle: 560, bars: [.48, 1, 1] },
];

export const SPECIALS = [
  { id: 'rocket', name: 'ROCKET SWARM', short: 'ROCKETS', cd: 7, range: 700, tip: 'Six guided rockets' },
  { id: 'tesla', name: 'TESLA CANNON', short: 'TESLA', cd: 5.5, range: 430, tip: 'Chains a stun between targets' },
  { id: 'flame', name: 'FLAMETHROWER', short: 'FLAME', cd: 6, range: 150, tip: 'Short, wide cone. Sets fires' },
  { id: 'harpoon', name: 'MAGNETIC HARPOON', short: 'HARPOON', cd: 6.5, range: 460, tip: 'Latches on and reels in' },
];

export const TIER1 = [
  { id: 'bore', name: 'HEAVY BORE', tip: 'Harder hits. Slower cycle.' },
  { id: 'belt', name: 'BELT DRIVE', tip: 'Rapid fire. Runs hotter.' },
  { id: 'scatter', name: 'SCATTERGUN', tip: 'Three-shot spread. Short reach.' },
];
export const TIER2 = [
  { id: 'arc', name: 'ARC ROUNDS', tip: 'Hits throw chain lightning.' },
  { id: 'blast', name: 'BLAST CAPS', tip: 'Every fourth volley explodes.' },
  { id: 'frost', name: 'FROST CORE', tip: 'Longer bursts. Chills targets.' },
];

export const MISSIONS = [
  { id: 'metal', name: 'METAL STORM', tag: 'Break the patrols. Gut the Dreadjaw.', par: 95, star: 'Clear in 95 s', sky: ['day', 'sunset', 'storm'] },
  { id: 'gate', name: 'GATE CRASH', tag: 'Twelve gold gates against the clock.', par: 45, star: 'Finish in 45 s', sky: ['day', 'day', 'sunset'] },
  { id: 'freight', name: 'SKY FREIGHT', tag: 'Keep the blue freighter flying.', par: 0, star: 'Cargo hull 70%+', sky: ['sunset', 'storm', 'night'] },
  { id: 'aces', name: 'BLACK ACES', tag: 'Three leaders. Three grudges.', par: 66, star: 'Clear in 66 s', sky: ['sunset', 'night', 'storm'] },
];

export const PERKS = [
  { id: 'turbo', name: 'TURBO', need: 2, tip: 'Faster boost recovery' },
  { id: 'gyro', name: 'GYRO', need: 5, tip: 'Quicker rolls' },
  { id: 'rack', name: 'RACK', need: 9, tip: 'Faster special reloads' },
];

// ---- persistence ----
const KEY = 'skyraiders.metalstorm.v1';
const blank = () => ({ medals: {}, best: {}, set: { plane: 0, special: 0, diff: 0, mission: 0, mute: false, sky: '', lang: /^tr/i.test(navigator.language || '') ? 'tr' : 'en' } });
export const save = blank();
export function loadSave() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && typeof o === 'object') {
      Object.assign(save.medals, o.medals); Object.assign(save.best, o.best); Object.assign(save.set, o.set);
      const s = save.set, ok = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);
      s.plane = ok(s.plane, 3); s.special = ok(s.special, 4); s.diff = ok(s.diff, 3); s.mission = ok(s.mission, 4);
      if (!['', 'day', 'sunset', 'storm', 'night'].includes(s.sky)) s.sky = ''; if (s.lang !== 'tr') s.lang = 'en';
    }
  } catch (e) { /* storage blocked or damaged: play on with defaults */ }
}
export function writeSave() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
export const mkey = (m, d) => MISSIONS[m].id + '-' + d;
export const medalsOf = (m, d) => save.medals[mkey(m, d)] || [0, 0, 0];
export function starCount() { let n = 0; for (let m = 0; m < 4; m++) for (let d = 0; d < 3; d++) for (const s of medalsOf(m, d)) n += s ? 1 : 0; return n; }
export const hasPerk = id => starCount() >= PERKS.find(p => p.id === id).need;
