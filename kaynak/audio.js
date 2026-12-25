import { V, clamp, rng, TAU, G, save } from './core.js';

// All sound is synthesised here into short buffers, then mixed through one limiter.
let ac = null, master, gunBus, fxBus, engBus, send, eng = null, ready = false; const B = {}; const shots = [[], [], []], tails = []; let voices = 0;
const q = rng(4242), nz = () => q() * 2 - 1; const L = { p: V(), r: V(1, 0, 0) };
export const audio = { played: {}, shots: 0, flashes: 0, get on() { return !!ac && ac.state === 'running'; }, get ctx() { return ac; } };

function buf(sec, fn) { const sr = ac.sampleRate, n = Math.ceil(sec * sr), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0); fn(d, sr, n); let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); if (m > 0) { const k = .95 / m; for (let i = 0; i < n; i++) d[i] *= k; } const f = Math.min(200, n); for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f; return b; }
const lp = c => { let y = 0; return x => (y += (x - y) * c); };
function thump(d, sr, t0, f0, f1, dec, a) { let ph = 0; const s = (t0 * sr) | 0, n = Math.min(d.length - s, dec * 5 * sr | 0); for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (f1 + (f0 - f1) * Math.exp(-t / (dec * .35))) / sr; d[s + i] += Math.sin(ph) * Math.exp(-t / dec) * a * Math.min(1, i / 18); } }
function noise(d, sr, t0, dec, a, lo, hi = 0, att = 0) { const s = (t0 * sr) | 0, n = Math.min(d.length - s, dec * 6 * sr | 0), f = lp(lo), h = lp(hi || .001); for (let i = 0; i < n; i++) { const t = i / sr, x = f(nz()); d[s + i] += (hi ? x - h(x) : x) * Math.exp(-t / dec) * a * (att ? Math.min(1, t / att) : 1); } }
function ring(d, sr, t0, fs, dec, a) { const s = (t0 * sr) | 0, n = Math.min(d.length - s, dec * 6 * sr | 0); for (const f of fs) { const p = q() * TAU, k = a / fs.length; for (let i = 0; i < n; i++) d[s + i] += Math.sin(p + TAU * f * i / sr) * Math.exp(-i / sr / dec) * k; } }
const sat = (d, k) => { for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k); };

const GUN = [ // low hit, crack, bolt, casing and echo character for each aircraft
  { len: .62, f: [96, 41], dec: .062, low: 1.25, crack: .95, cd: .017, mid: .034, bolt: [1850, 2790, 4130], bt: .046, ba: .34, case: 3, echo: .16 },
  { len: .4, f: [128, 58], dec: .036, low: .95, crack: 1.0, cd: .011, mid: .021, bolt: [2600, 3900, 5600], bt: .023, ba: .24, case: 2, echo: .1 },
  { len: 1.05, f: [70, 27], dec: .15, low: 1.7, crack: .85, cd: .028, mid: .08, bolt: [980, 1510, 2370], bt: .13, ba: .42, case: 2, echo: .28 },
];
function makeShot(p) { const g = GUN[p], j = () => 1 + (q() - .5) * .14; return buf(g.len, (d, sr) => {
  thump(d, sr, 0, g.f[0] * j(), g.f[1] * j(), g.dec * j(), g.low); noise(d, sr, 0, g.cd * j(), g.crack * 1.5, .9, .25); noise(d, sr, .001, g.mid * j(), .9, .22 * j()); sat(d, 1.7);
  ring(d, sr, g.bt * j(), g.bolt.map(f => f * j()), .017, g.ba); noise(d, sr, g.bt * j(), .006, g.ba * .7, .8, .3);
  for (let i = 0; i < g.case; i++) ring(d, sr, g.bt + .05 + q() * (g.len - g.bt - .12), [4700 + q() * 3800, 7100 + q() * 2600], .007, .085);
  noise(d, sr, .085 * j(), g.echo, .16, .06, 0, .012); noise(d, sr, .19 * j(), g.echo * 1.2, .09, .035, 0, .03); }); }
function makeTail(p) { const g = GUN[p]; return buf(2.1, (d, sr) => { for (let i = 0; i < 5; i++) { noise(d, sr, .06 + i * .17 + q() * .05, .2 + i * .07, .8 / (1 + i * .75), .05 / (1 + i * .35) * (p === 2 ? .7 : 1), 0, .02); thump(d, sr, .06 + i * .17, g.f[0] * .8, g.f[1], .08, .4 / (1 + i)); } }); }
const MAKE = {
  boom: [1.6, (d, s) => { thump(d, s, 0, 92, 26, .26, 1.5); noise(d, s, 0, .05, 1.2, .7, .2); noise(d, s, .01, .34, 1.1, .11); noise(d, s, .1, .5, .4, .04); sat(d, 1.8); for (let i = 0; i < 5; i++) ring(d, s, .1 + q() * .6, [700 + q() * 2400], .04, .1); }],
  bigboom: [3.6, (d, s) => { thump(d, s, 0, 70, 19, .6, 1.7); thump(d, s, .22, 60, 21, .5, 1.1); noise(d, s, 0, .09, 1.1, .6, .1); noise(d, s, 0, .9, 1.2, .07); noise(d, s, .3, 1.1, .8, .03); sat(d, 2); for (let i = 0; i < 9; i++) ring(d, s, .2 + q() * 2, [180 + q() * 900, 400 + q() * 900], .12, .22); }],
  rocket: [1.2, (d, s) => { const f = lp(.3), h = lp(.03); for (let i = 0; i < d.length; i++) { const t = i / s, x = f(nz()); d[i] += (x - h(x)) * Math.min(1, t / .02) * Math.exp(-t / .3) * (1 + .4 * Math.sin(t * 180)); } thump(d, s, 0, 150, 60, .05, .8); }],
  tesla: [1.1, (d, s) => { let e = 1; for (let i = 0; i < d.length; i++) { const t = i / s; if (i % 190 === 0) e = q() < .55 ? 1 : .12; const w = ((t * 118) % 1) * 2 - 1; d[i] += (w * .55 + nz() * .6) * e * Math.exp(-t / .26); } sat(d, 1.6); thump(d, s, 0, 210, 55, .07, 1); ring(d, s, 0, [2900, 4350], .12, .22); }],
  harpoon: [1.3, (d, s) => { thump(d, s, 0, 170, 52, .07, 1.2); ring(d, s, 0, [420, 633, 1190, 1870], .16, .9); for (let i = 0; i < d.length; i++) { const t = i / s; if (t > .08) d[i] += Math.sign(Math.sin(TAU * (90 + t * 60) * t)) * nz() * .22 * Math.exp(-(t - .08) / .4); } }],
  latch: [.8, (d, s) => { ring(d, s, 0, [310, 720, 1330, 2210], .14, 1.2); thump(d, s, 0, 120, 48, .08, 1); noise(d, s, 0, .012, .8, .8, .2); }],
  rico: [.5, (d, s) => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / s; p += TAU * (3300 * Math.exp(-t * 3.4) + 700) / s; d[i] += Math.sin(p + Math.sin(p * .51) * .8) * Math.exp(-t / .1) * .8; } noise(d, s, 0, .008, 1, .8, .3); }],
  hit: [.35, (d, s) => { ring(d, s, 0, [260, 410, 930, 1720], .05, 1); noise(d, s, 0, .014, 1, .5, .1); thump(d, s, 0, 130, 60, .04, 1); }],
  tick: [.08, (d, s) => { ring(d, s, 0, [2400, 3700], .012, 1); }],
  tear: [1.4, (d, s) => { const f = lp(.4), h = lp(.06); let g = 1; for (let i = 0; i < d.length; i++) { const t = i / s; if (i % 340 === 0) g = .2 + q(); const x = f(nz()); d[i] += (x - h(x)) * g * Math.exp(-t / .24) + Math.sin(TAU * (520 - t * 240) * t + Math.sin(t * 300) * 3) * .35 * Math.exp(-t / .3); } thump(d, s, 0, 120, 40, .12, .9); ring(d, s, .05, [233, 587, 911, 1423], .22, .6); }],
  flyby: [1.5, (d, s) => { const f = lp(.12); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / s, e = Math.exp(-(((t - .55) / .24) ** 2)); p += TAU * (190 - 90 / (1 + Math.exp(-(t - .55) * 16))) / s; d[i] += (f(nz()) * 1.6 + (((p / TAU) % 1) * 2 - 1) * .55) * e; } }],
  splash: [1.5, (d, s) => { noise(d, s, 0, .34, 1, .25, .01, .015); noise(d, s, .15, .5, .5, .5, .1, .1); thump(d, s, 0, 80, 34, .12, .7); }],
  gate: [.9, (d, s) => { ring(d, s, 0, [784, 1568], .2, .8); ring(d, s, .09, [1175, 2350], .28, .8); }],
  perfect: [1.2, (d, s) => { [784, 988, 1175, 1568].forEach((f, i) => ring(d, s, i * .06, [f, f * 2.01, f * 3.02], .28, .8)); }],
  warn: [.42, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = Math.sign(Math.sin(TAU * (t % .2 < .1 ? 740 : 560) * t)) * .4 * Math.min(1, (.42 - t) * 20); } }],
  charge: [1.3, (d, s) => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / s; p += TAU * (160 + 900 * (t / 1.3) ** 2) / s; d[i] = (((p / TAU) % 1) * 2 - 1) * .5 * (t / 1.3) + nz() * .1 * t; } }],
  ui: [.12, (d, s) => { ring(d, s, 0, [620, 1240], .022, 1); noise(d, s, 0, .004, .6, .7); }],
  beep: [.24, (d, s) => { ring(d, s, 0, [660, 1320], .07, 1); }], go: [.7, (d, s) => { ring(d, s, 0, [990, 1980, 2970], .2, 1); }],
  thunder: [4.2, (d, s) => { noise(d, s, 0, .08, .8, .4, .05); for (let i = 0; i < 7; i++) noise(d, s, .1 + q() * 1.8, .4 + q() * .5, .7, .02 + q() * .025, 0, .05); thump(d, s, .1, 50, 24, .9, .7); }],
  win: [2.4, (d, s) => { [[0, 392], [.16, 523], [.32, 659], [.48, 784], [.8, 659], [.96, 1047]].forEach(([t, f]) => { for (let i = (t * s) | 0, k = 0; i < d.length; i++, k++) { const u = k / s; let v = 0; for (let h = 1; h < 7; h++) v += Math.sin(TAU * f * h * u) / h; d[i] += v * .3 * Math.min(1, u * 60) * Math.exp(-u / (t > .9 ? .7 : .22)); } }); }],
  lose: [2, (d, s) => { [[0, 311], [.3, 277], [.6, 208]].forEach(([t, f]) => { for (let i = (t * s) | 0, k = 0; i < d.length; i++, k++) { const u = k / s; let v = 0; for (let h = 1; h < 6; h++) v += Math.sin(TAU * f * h * u) / h; d[i] += v * .3 * Math.min(1, u * 40) * Math.exp(-u / (t > .5 ? .6 : .24)); } }); }],
  roll: [.6, (d, s) => { const f = lp(.2); for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = f(nz()) * Math.sin(Math.PI * Math.min(1, t / .5)) ** 2; } }],
  flare: [.5, (d, s) => { noise(d, s, 0, .12, 1, .5, .1); thump(d, s, 0, 300, 140, .04, .6); }],
};

let hold = false; // paused: a click or key press must not bring the sound back
export function unlockAudio() {
  if (ac) { if (!hold && ac.state === 'suspended' && !document.hidden) ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { ac = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
  master = ac.createGain(); master.gain.value = save.set.mute ? 0 : .8; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .16; const cap = ac.createWaveShaper(); const cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 1.15) * .92; cap.curve = cv; lim.connect(cap); cap.connect(master); master.connect(ac.destination);
  gunBus = ac.createGain(); fxBus = ac.createGain(); engBus = ac.createGain(); gunBus.gain.value = .62; fxBus.gain.value = .7; engBus.gain.value = .5; [gunBus, fxBus, engBus].forEach(b => b.connect(lim));
  const ir = ac.createBuffer(2, ac.sampleRate * 1.7, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c), f = lp(.16); for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate; d[i] = f(nz()) * Math.exp(-t / .38) * (t < .05 ? 0 : 1) * (1 + 1.6 * Math.exp(-(((t - .17) / .018) ** 2)) + 1.2 * Math.exp(-(((t - .34) / .025) ** 2))); } } send = ac.createConvolver(); send.buffer = ir; const sg = ac.createGain(); sg.gain.value = .34; gunBus.connect(sg); fxBus.connect(sg); sg.connect(send); send.connect(lim);
  // build buffers in slices so the first click never freezes the page
  const jobs = []; const first = save.set.plane; for (const p of [first, (first + 1) % 3, (first + 2) % 3]) { for (let i = 0; i < 6; i++) jobs.push(() => shots[p].push(makeShot(p))); jobs.push(() => (tails[p] = makeTail(p))); } for (const k in MAKE) jobs.push(() => (B[k] = buf(...MAKE[k])));
  const run = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 9) jobs.shift()(); if (jobs.length) setTimeout(run, 4); else ready = true; }; for (let i = 0; i < 3; i++) jobs.shift()(); run(); startEngine();
}
export const audioReady = () => ready;
export function setMute(m) { save.set.mute = m; if (master) master.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .03); }
export function suspendAudio(s) { hold = !!s; if (!ac) return; if (s) ac.suspend(); else ac.resume(); }
function src(b, rate, vol, pan, bus, cut) { if (!ac || !b || hold || voices > 46) return null; const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = clamp(pan, -1, 1); let o = s; if (cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; s.connect(f); o = f; } o.connect(g); g.connect(p); p.connect(bus); voices++; s.onended = () => { voices--; p.disconnect(); }; s.start(); return s; }
export function listen(cam) { L.p.copy(cam.position); L.r.set(1, 0, 0).applyQuaternion(cam.quaternion); }
const _d = V();
export function sfx(name, pos = null, vol = 1, rate = 1) { audio.played[name] = (audio.played[name] || 0) + 1; if (!ac) return; if (!pos) return src(B[name], rate, vol, 0, fxBus); _d.copy(pos).sub(L.p); const D = _d.length(), g = vol / (1 + (D / 95) ** 1.35); if (g < .015) return; src(B[name], rate * (.95 + Math.random() * .1), g, _d.dot(L.r) / (D + 12) * .95, fxBus, D > 140 ? Math.max(700, 9000 - D * 11) : 0); }
let lastTake = -1, duckT = 0;
export function gunShot(plane, side, vol = 1) { audio.shots++; duckT = .16; const a = shots[plane]; if (!ac || !a.length) return; let i = (Math.random() * a.length) | 0; if (i === lastTake) i = (i + 1) % a.length; lastTake = i; src(a[i], 1 + (Math.random() - .5) * .05, vol * [.8, .5, 1][plane], side * [.55, .18, .5][plane], gunBus); }
export function gunTail(plane) { if (ac) src(tails[plane], 1, [.5, .42, .8][plane], 0, gunBus); }
export function enemyGun(pos) { sfx('hit', pos, .3, .7); }

function startEngine() {
  const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = nz(); const loop = () => { const s = ac.createBufferSource(); s.buffer = n; s.loop = true; s.start(0, Math.random()); return s; };
  const e = (eng = {}); e.o1 = ac.createOscillator(); e.o1.type = 'sawtooth'; e.o2 = ac.createOscillator(); e.o2.type = 'square'; e.o3 = ac.createOscillator(); e.o3.type = 'sawtooth'; e.f = ac.createBiquadFilter(); e.f.type = 'lowpass'; e.f.frequency.value = 500; e.f.Q.value = 2; e.g = ac.createGain(); e.g.gain.value = 0; e.am = ac.createGain(); e.am.gain.value = .7; e.lfo = ac.createOscillator(); e.lfo.type = 'triangle'; const lg = ac.createGain(); lg.gain.value = .3; e.lfo.connect(lg); lg.connect(e.am.gain); const g2 = ac.createGain(); g2.gain.value = .5; e.o1.connect(e.f); e.o2.connect(g2); g2.connect(e.f); e.o3.connect(e.f); e.f.connect(e.am); e.am.connect(e.g); e.g.connect(engBus);
  e.w = loop(); e.wf = ac.createBiquadFilter(); e.wf.type = 'bandpass'; e.wf.Q.value = .7; e.wg = ac.createGain(); e.wg.gain.value = 0; e.w.connect(e.wf); e.wf.connect(e.wg); e.wg.connect(engBus);
  e.mo = ac.createOscillator(); e.mo.type = 'sawtooth'; e.mf = ac.createBiquadFilter(); e.mf.type = 'bandpass'; e.mf.Q.value = 3; e.mg = ac.createGain(); e.mg.gain.value = 0; e.mo.connect(e.mf); e.mf.connect(e.mg); e.mg.connect(gunBus);
  e.fl = loop(); e.ff = ac.createBiquadFilter(); e.ff.type = 'lowpass'; e.ff.frequency.value = 900; e.fg = ac.createGain(); e.fg.gain.value = 0; e.fl.connect(e.ff); e.ff.connect(e.fg); e.fg.connect(fxBus); for (const o of [e.o1, e.o2, e.o3, e.lfo, e.mo]) o.start();
}
const EN = [{ f: 56, lfo: 21, cut: 620, o3: 1.5 }, { f: 88, lfo: 34, cut: 1150, o3: 2.01 }, { f: 39, lfo: 14, cut: 430, o3: 1.02 }]; let et = 0;
export function engineUpdate(dt, s) { // s: {plane, spd 0..1, load 0..1, boost, on, spin, flame}
  duckT -= dt; et -= dt; if (!eng || et > 0) return; et = .045; const t = ac.currentTime, k = EN[s.plane], T = .09, set = (p, v, c = T) => p.setTargetAtTime(v, t, c); const f = k.f * (.72 + s.spd * .5 + (s.boost ? .3 : 0) - s.load * .07);
  set(eng.o1.frequency, f); set(eng.o2.frequency, f * .5); set(eng.o3.frequency, f * k.o3); set(eng.lfo.frequency, k.lfo * (.7 + s.spd * .6)); set(eng.f.frequency, k.cut * (.7 + s.spd * .7 + (s.boost ? .9 : 0))); set(eng.g.gain, s.on ? (.2 + s.spd * .09 + (s.boost ? .08 : 0)) * (duckT > 0 ? .62 : 1) : 0);
  set(eng.wf.frequency, 260 + s.spd * 900 + s.load * 300); set(eng.wg.gain, s.on ? .02 + s.spd * .12 + s.load * .05 + (s.boost ? .1 : 0) : 0); set(eng.mo.frequency, 60 + s.spin * 5.2, .05); set(eng.mf.frequency, 300 + s.spin * 34, .05); set(eng.mg.gain, s.spin > 2 ? .1 * Math.min(1, s.spin / 30) : 0, .05); set(eng.fg.gain, s.flame ? .75 : 0, .05); set(eng.ff.frequency, 700 + Math.random() * 700, .03);
}
