import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import tenderUrl from '../assets/bgm/tender.bin?url';
import calmUrl from '../assets/bgm/tender-calm.bin?url';
import fleetingUrl from '../assets/bgm/fleeting.bin?url';
import { loadSound } from './storage';

// scripts/bgm.py で掛けた XOR を外す鍵
const KEY = new TextEncoder().encode('yomi-no-hone-soudan');

interface Track {
  url: string;
  /** 終点まで来たら戻る位置（秒）。終点はファイルの末尾 */
  loopStart: number;
  gain: number;
  /** 同じ値どうしは同じ曲の別バージョン。切り替えても曲の途中から続ける */
  take?: string;
}

const TRACKS = {
  top: { url: tenderUrl, loopStart: 67.956, gain: 1, take: 'tender' },
  // ヒントを読む邪魔をしないよう、メロディなし版をさらに控えめに
  think: { url: calmUrl, loopStart: 67.956, gain: 0.7, take: 'tender' },
  truth: { url: fleetingUrl, loopStart: 62.8797, gain: 1 },
} satisfies Record<string, Track>;

export type BgmId = keyof typeof TRACKS;

const FADE_S = 1.2;
// 3分の曲を展開すると1曲数十MBになるので、BGM だけ低めのサンプリングレートで鳴らす
const SAMPLE_RATE = 32000;

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let { bgm: enabled, bgmVol: volume } = loadSound();
let wanted: BgmId | null = null;
interface Playing {
  id: BgmId;
  gain: GainNode;
  src?: AudioBufferSourceNode;
  /** 鳴らし始めた時刻と、そのときの曲の位置 */
  at?: number;
  from?: number;
}

function position(p: Playing, now: number) {
  if (!p.src?.buffer || p.at === undefined || p.from === undefined) return 0;
  const { loopStart, loopEnd } = p.src;
  const t = p.from + now - p.at;
  return t < loopEnd ? t : loopStart + ((t - loopStart) % (loopEnd - loopStart));
}
let playing: Playing | null = null;

function context() {
  if (!ctx) {
    try {
      ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
    } catch {
      try { ctx = new AudioContext(); } catch { return null; }
    }
    bus = ctx.createGain();
    bus.gain.value = volume;
    bus.connect(ctx.destination);
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
  return ctx;
}

const bytes = new Map<string, Promise<ArrayBuffer | null>>();
function load(url: string) {
  let p = bytes.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => {
        if (!b) return null;
        const u = new Uint8Array(b);
        for (let i = 0; i < u.length; i++) u[i] ^= KEY[i % KEY.length];
        return b;
      })
      .catch(() => null);
    bytes.set(url, p);
  }
  return p;
}

// 展開済みの音は今鳴らしている曲の分だけ持つ
const decoded = new Map<string, Promise<AudioBuffer | null>>();
function buffer(c: AudioContext, url: string) {
  let p = decoded.get(url);
  if (!p) {
    p = load(url).then((b) => (b ? c.decodeAudioData(b.slice(0)) : null)).catch(() => null);
    decoded.set(url, p);
  }
  return p;
}

function fadeOut(p: Playing | null) {
  if (!p) return;
  const g = p.gain.gain;
  const t = p.gain.context.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(0, t + FADE_S);
  p.src?.stop(t + FADE_S + 0.05);
  setTimeout(() => {
    p.gain.disconnect();
    const keep = wanted && TRACKS[wanted].url;
    for (const url of decoded.keys()) if (url !== keep) decoded.delete(url);
  }, (FADE_S + 0.2) * 1000);
}

function apply() {
  const id = enabled ? wanted : null;
  if (playing?.id === id) return;
  const prev = playing;
  fadeOut(prev);
  playing = null;
  if (!id) return;
  const c = context();
  if (!c || !bus) return;
  const tr: Track = TRACKS[id];
  const follow = prev && tr.take && (TRACKS[prev.id] as Track).take === tr.take ? prev : null;
  const me: Playing = { id, gain: c.createGain() };
  me.gain.gain.value = 0;
  me.gain.connect(bus);
  playing = me;
  void buffer(c, tr.url).then((buf) => {
    if (playing !== me || !buf) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = tr.loopStart;
    src.loopEnd = buf.duration;
    src.connect(me.gain);
    const t = c.currentTime;
    me.gain.gain.setValueAtTime(0, t);
    me.gain.gain.linearRampToValueAtTime(tr.gain, t + FADE_S);
    me.at = t;
    me.from = follow ? position(follow, t) : 0;
    src.start(t, me.from);
    me.src = src;
  });
}

/** 画面に合う曲を指定する。同じ曲なら続きのまま、違えばフェードで繋ぐ。null で止める */
export function playBgm(id: BgmId | null) {
  wanted = id;
  apply();
}

export function setBgm(on: boolean, vol: number) {
  enabled = on;
  volume = vol;
  if (bus && ctx) bus.gain.setTargetAtTime(vol, ctx.currentTime, 0.05);
  apply();
}

// アプリが裏に回ったら止め、戻ったら続きから鳴らす
const pause = (hidden: boolean) => {
  if (!ctx) return;
  void (hidden ? ctx.suspend() : ctx.resume());
};
document.addEventListener('visibilitychange', () => pause(document.hidden));
if (Capacitor.isNativePlatform()) void App.addListener('appStateChange', ({ isActive }) => pause(!isActive));

// 自動再生を止めるブラウザでは、最初のタップまで鳴り始めない
document.addEventListener('pointerdown', () => { if (ctx?.state === 'suspended' && !document.hidden) void ctx.resume(); }, { capture: true });
