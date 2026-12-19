import { loadSound } from './storage';

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let { se: on, seVol: vol } = loadSound();

export const setSe = (enabled: boolean, volume: number) => {
  on = enabled;
  vol = volume;
  if (bus) bus.gain.value = volume;
};

export const isMuted = () => !on;

/** 効果音の出口。音量設定はここで掛ける */
export function seOut(): AudioNode | null {
  const c = ac();
  if (!c) return null;
  if (!bus) {
    bus = c.createGain();
    bus.gain.value = vol;
    bus.connect(c.destination);
  }
  return bus;
}

export function ac(): AudioContext | null {
  if (!ctx) {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(f: number, t0: number, d: number, type: OscillatorType = 'sine', v = 0.18, f2?: number) {
  if (!on) return;
  const c = ac();
  const out = seOut();
  if (!c || !out) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const t = c.currentTime + t0;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + d + 0.05);
}

/** 紙がこすれる音。帯域を絞ったノイズを、こすり始めと終わりで2回ふくらませる */
function rustle(d = 0.26) {
  if (!on) return;
  const c = ac();
  const out = seOut();
  if (!c || !out) return;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate);
  const ch = buf.getChannelData(0);
  for (let k = 0; k < ch.length; k++) ch[k] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.8;
  const g = c.createGain();
  const t = c.currentTime;
  bp.frequency.setValueAtTime(1800, t);
  bp.frequency.linearRampToValueAtTime(3600, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.12, t + d * 0.25);
  g.gain.linearRampToValueAtTime(0.04, t + d * 0.55);
  g.gain.linearRampToValueAtTime(0.09, t + d * 0.75);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(bp).connect(g).connect(out);
  src.start(t);
}

export const SE = {
  tap: () => tone(700, 0, 0.07, 'triangle', 0.14),
  start: () => {
    tone(523, 0, 0.12, 'triangle');
    tone(784, 0.1, 0.22, 'triangle');
  },
  pass: () => tone(320, 0, 0.28, 'sine', 0.14, 980),
  ok: () => {
    tone(784, 0, 0.14, 'triangle', 0.22);
    tone(1047, 0.12, 0.4, 'triangle', 0.22);
    tone(1568, 0.24, 0.35, 'sine', 0.08);
  },
  ng: () => {
    tone(233, 0, 0.2, 'square', 0.07, 200);
    tone(175, 0.18, 0.38, 'square', 0.07, 120);
  },
  tick: () => tone(1200, 0, 0.05, 'sine', 0.08),
  roll: () => tone(1500 + Math.random() * 600, 0, 0.03, 'square', 0.03),
  don: () => {
    tone(160, 0, 0.25, 'sine', 0.35, 60);
    tone(90, 0, 0.18, 'triangle', 0.25);
  },
  stamp: () => {
    tone(150, 0.16, 0.22, 'sine', 0.4, 50);
    tone(70, 0.16, 0.16, 'triangle', 0.3);
    for (let k = 0; k < 4; k++) tone(2400 + Math.random() * 1600, 0.16 + k * 0.012, 0.03, 'square', 0.035);
  },
  gulp: () => {
    tone(620, 0.42, 0.09, 'triangle', 0.16, 380);
    tone(520, 0.54, 0.16, 'triangle', 0.16, 240);
  },
  shatter: () => {
    tone(110, 0, 0.3, 'sine', 0.3, 45);
    for (let k = 0; k < 14; k++) tone(2000 + Math.random() * 2600, 0.02 + k * 0.022, 0.07, 'square', 0.035, 700);
  },
  rip: () => { for (let k = 0; k < 9; k++) tone(900 + Math.random() * 1400, k * 0.025, 0.04, 'square', 0.04); },
  page: () => rustle(),
  flip: () => tone(500, 0, 0.18, 'sine', 0.16, 1400),
  unlock: () => [1047, 1319, 1568, 2093].forEach((f, k) => tone(f, k * 0.07, 0.3, 'sine', 0.13)),
  fan: (p: number) => {
    const n = p >= 70 ? [523, 659, 784, 1047, 1319] : p >= 40 ? [523, 659, 784, 1047] : [392, 349, 330, 262];
    n.forEach((f, k) => tone(f, k * 0.13, k === n.length - 1 ? 0.7 : 0.18, 'triangle', 0.18));
  },
};
