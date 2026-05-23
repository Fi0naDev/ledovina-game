/* sound.js — procedural audio, zero external files */
let ctx;
let musicMaster, musicOscs = [], musicOn = false;
let thawNode = null;
let lastStep = 0, lastAlert = 0;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

export function resume() { const c = ac(); if (c.state === 'suspended') c.resume(); }

/* ── helpers ── */
function noiseBuf(dur) {
  const c = ac(), n = (dur * c.sampleRate) | 0;
  const b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function tone(freq, type, vol, dur, delay = 0) {
  const c = ac(), t = c.currentTime + delay;
  const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function swept(f0, f1, type, vol, dur) {
  const c = ac(), t = c.currentTime;
  const o = c.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function burst(dur, hpFreq, vol) {
  const c = ac(), t = c.currentTime;
  const s = c.createBufferSource(); s.buffer = noiseBuf(dur);
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hpFreq;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(c.destination);
  s.start(t); s.stop(t + dur + 0.02);
}

/* ══════════ MUSIC — dark ambient drone ══════════ */
export function startMusic() {
  stopMusic();
  const c = ac();
  musicOn = true;

  musicMaster = c.createGain();
  musicMaster.gain.setValueAtTime(0, c.currentTime);
  musicMaster.gain.linearRampToValueAtTime(0.13, c.currentTime + 4);
  musicMaster.connect(c.destination);

  function drn(f, type, v) {
    const o = c.createOscillator(); o.type = type; o.frequency.value = f;
    const g = c.createGain(); g.gain.value = v;
    o.connect(g).connect(musicMaster); o.start(); return o;
  }

  const o1 = drn(55, 'sine', 0.45);       // fundamental drone A1
  const o2 = drn(82.5, 'triangle', 0.12); // fifth above
  const o3 = drn(110, 'sine', 0.06);      // octave

  // slow pitch wobble
  const lfo = c.createOscillator(); lfo.frequency.value = 0.11;
  const lg = c.createGain(); lg.gain.value = 2.5;
  lfo.connect(lg).connect(o1.frequency); lfo.start();

  // eerie high pad
  const pad = c.createOscillator(); pad.type = 'sine'; pad.frequency.value = 330;
  const pf = c.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 360;
  const pg = c.createGain(); pg.gain.value = 0.03;
  pad.connect(pf).connect(pg).connect(musicMaster); pad.start();

  // breathing on pad
  const lfo2 = c.createOscillator(); lfo2.frequency.value = 0.065;
  const lg2 = c.createGain(); lg2.gain.value = 0.025;
  lfo2.connect(lg2).connect(pg.gain); lfo2.start();

  musicOscs = [o1, o2, o3, lfo, pad, lfo2];
}

export function stopMusic() {
  musicOn = false;
  if (!musicMaster) return;
  musicMaster.disconnect();
  musicOscs.forEach(o => { try { o.stop(); } catch {} });
  musicOscs = []; musicMaster = null;
}

/* ══════════ FOOTSTEP ══════════ */
export function footstep() {
  const c = ac(), now = c.currentTime;
  if (now - lastStep < 0.36) return;
  lastStep = now;

  const s = c.createBufferSource(); s.buffer = noiseBuf(0.055);
  const f = c.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = 180 + Math.random() * 220; f.Q.value = 1.3;
  const g = c.createGain();
  g.gain.setValueAtTime(0.13, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
  s.connect(f).connect(g).connect(c.destination);
  s.start(now); s.stop(now + 0.07);
}

/* ══════════ ICE SHOT — Ledovina fires ══════════ */
export function iceShot() {
  swept(900, 170, 'sine', 0.18, 0.32);
  tone(1300, 'sine', 0.07, 0.18);       // crystal shimmer
}

/* ══════════ PLAYER HIT ══════════ */
export function playerHit() {
  swept(110, 32, 'sine', 0.28, 0.25);   // thud
  burst(0.1, 2500, 0.16);               // ice shatter
}

/* ══════════ THAW LOOP (continuous) ══════════ */
export function initThaw() {
  if (thawNode) return;
  const c = ac();
  const buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < c.sampleRate; i++)
    d[i] = (Math.random() * 2 - 1) * 0.35 + Math.sin(i / c.sampleRate * 940) * 0.65;
  const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 350;
  const g = c.createGain(); g.gain.value = 0;
  s.connect(f).connect(g).connect(c.destination); s.start();
  thawNode = { s, f, g };
}

export function setThaw(on, progress = 0) {
  if (!thawNode) initThaw();
  const c = ac(), now = c.currentTime;
  const v = on ? 0.05 + progress * 0.12 : 0;
  thawNode.g.gain.cancelScheduledValues(now);
  thawNode.g.gain.setValueAtTime(thawNode.g.gain.value, now);
  thawNode.g.gain.linearRampToValueAtTime(v, now + 0.04);
  if (on) thawNode.f.frequency.value = 300 + progress * 700;
}

/* ══════════ HEAT HAND PICKUP ══════════ */
export function pickup() {
  [440, 554, 660].forEach((f, i) => tone(f, 'sine', 0.16, 0.25, i * 0.065));
}

/* ══════════ CUBE THAWED ══════════ */
export function cubeComplete() {
  [523, 659, 784].forEach((f, i) => tone(f, 'triangle', 0.13, 0.4, i * 0.09));
}

/* ══════════ VICTORY ══════════ */
export function victorySound() {
  stopMusic();
  // warm major arpeggio C E G C5
  [262, 330, 392, 523].forEach((f, i) => tone(f, 'sine', 0.14, 1.8, i * 0.13));
}

/* ══════════ GAME OVER ══════════ */
export function gameOverSound() {
  stopMusic();
  swept(380, 45, 'sawtooth', 0.2, 1.1);  // descending doom
  burst(0.5, 800, 0.12);                  // crackle
}

/* ══════════ BOSS ALERT — detects you ══════════ */
export function bossAlert() {
  const c = ac(), now = c.currentTime;
  if (now - lastAlert < 5) return;
  lastAlert = now;
  // dissonant minor-second stab
  [220, 233].forEach(f => {
    const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f;
    const bf = c.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.value = 480;
    const g = c.createGain();
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    o.connect(bf).connect(g).connect(c.destination);
    o.start(now); o.stop(now + 0.5);
  });
}
