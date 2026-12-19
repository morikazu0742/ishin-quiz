import { ac, isMuted, seOut } from './sound';

/**
 * パック開封のジングル（ファミコン風）。効果音と同じ音量設定で鳴らす。
 * 楽譜は「音名:長さ」を空白で並べた文字列で、長さは8分音符いくつ分か。
 * '-' は休符、ドラムは k(キック) s(スネア) h(ハイハット)。
 */
type Voice = 'pulse' | 'pulse12' | 'tri' | 'drum';

interface Track {
  voice: Voice;
  vol: number;
  notes: string;
}

export interface Song {
  bpm: number;
  tracks: Track[];
}

export const SONGS = {
  suspense: {
    bpm: 300,
    tracks: [
      { voice: 'pulse12', vol: 0.07, notes: 'C5:1 C#5:1 D5:1 D#5:1 E5:1 F5:1 F#5:1 G5:1 G#5:1 A5:1 A#5:1 B5:1 C6:1' },
      { voice: 'tri', vol: 0.2, notes: 'C3:2 C3:2 C3:2 C3:2 C3:2 G2:3' },
      { voice: 'drum', vol: 0.1, notes: 's:1 s:1 s:1 s:1 s:1 s:1 s:1 s:1 s:1 s:1 s:1 s:1 k:1' },
    ],
  },
  fanfare: {
    bpm: 180,
    tracks: [
      { voice: 'pulse', vol: 0.12, notes: 'C5:1 E5:1 G5:1 C6:3' },
      { voice: 'tri', vol: 0.25, notes: 'C3:1 C3:1 G3:1 C4:3' },
    ],
  },
  fanfareBig: {
    bpm: 168,
    tracks: [
      { voice: 'pulse', vol: 0.12, notes: 'G4:1 C5:1 E5:1 G5:1 C6:2 G5:1 C6:1 E6:6 D6:1 E6:1 G6:6' },
      { voice: 'pulse12', vol: 0.06, notes: 'E4:1 G4:1 C5:1 E5:1 G5:2 E5:1 G5:1 C6:6 B5:1 C6:1 E6:6' },
      { voice: 'tri', vol: 0.25, notes: 'C3:4 C3:2 C3:2 F3:4 G3:4 C3:6' },
      { voice: 'drum', vol: 0.12, notes: 'k:1 h:1 k:1 h:1 s:2 s:1 s:1 k:2 h:2 s:2 h:2 k:1 s:1 s:1 s:1 k:2' },
    ],
  },
} satisfies Record<string, Song>;

export type JingleId = keyof typeof SONGS;

interface Note {
  voice: Voice;
  vol: number;
  pitch: string;
  len: number;
}

const SEMI: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
const freq = (pitch: string) => {
  const m = /^([A-G])(#?)(\d)$/.exec(pitch);
  if (!m) return 0;
  return 440 * 2 ** ((SEMI[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12) / 12);
};

/** 曲を「何ステップ目にどの音が鳴るか」の表にする */
function compile(song: Song): { steps: Note[][]; length: number } {
  const steps: Note[][] = [];
  let length = 0;
  for (const tr of song.tracks) {
    let at = 0;
    for (const tok of tr.notes.split(/\s+/)) {
      const [pitch, len] = tok.split(':');
      const n = Number(len);
      if (pitch !== '-') (steps[at] ??= []).push({ voice: tr.voice, vol: tr.vol, pitch, len: n });
      at += n;
    }
    length = Math.max(length, at);
  }
  return { steps, length };
}

const waves = new WeakMap<BaseAudioContext, Record<string, PeriodicWave>>();
// 矩形波のデューティ比を変えるとファミコンらしい細い音になる
function pulseWave(c: BaseAudioContext, duty: number) {
  const cache = waves.get(c) ?? {};
  waves.set(c, cache);
  const key = String(duty);
  if (!cache[key]) {
    const n = 32;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    cache[key] = c.createPeriodicWave(real, imag);
  }
  return cache[key];
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(c: BaseAudioContext) {
  let b = noises.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(c, b);
  }
  return b;
}

function envelope(c: BaseAudioContext, out: AudioNode, t: number, d: number, v: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.005);
  g.gain.setTargetAtTime(v * 0.6, t + 0.02, 0.08);
  g.gain.setTargetAtTime(0, t + d, 0.02);
  g.connect(out);
  return g;
}

function drum(c: BaseAudioContext, out: AudioNode, kind: string, t: number, v: number) {
  if (kind === 'k') {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(v * 2.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.16);
    return;
  }
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = kind === 's' ? 'bandpass' : 'highpass';
  f.frequency.value = kind === 's' ? 1800 : 7000;
  const g = c.createGain();
  const d = kind === 's' ? 0.12 : 0.04;
  g.gain.setValueAtTime(v * (kind === 's' ? 2 : 1), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + d + 0.01);
}

function play(c: BaseAudioContext, out: AudioNode, n: Note, t: number, stepDur: number) {
  if (n.voice === 'drum') return drum(c, out, n.pitch, t, n.vol);
  const d = n.len * stepDur * 0.88;
  const o = c.createOscillator();
  if (n.voice === 'tri') o.type = 'triangle';
  else o.setPeriodicWave(pulseWave(c, n.voice === 'pulse12' ? 0.125 : 0.25));
  o.frequency.value = freq(n.pitch);
  o.connect(envelope(c, out, t, d, n.vol));
  o.start(t);
  o.stop(t + d + 0.15);
}

export function playJingle(id: JingleId) {
  if (isMuted()) return;
  const c = ac();
  const out = seOut();
  if (!c || !out) return;
  const song: Song = SONGS[id];
  const { steps, length } = compile(song);
  const dur = 30 / song.bpm;
  const t0 = c.currentTime + 0.05;
  for (let k = 0; k < length; k++) steps[k]?.forEach((n) => play(c, out, n, t0 + k * dur, dur));
}
