import { NATIVE, showAd } from '../lib/native';
import { TREASURES, type Collection, type Treasure } from './treasure';
import type { CharId } from './chars';

export const PLAYS_PER_AD = 3;
export const BOOST_MAX = 3;
export const TIME_MULT = 2;
export const SCORE_MULT = 1.5;

export type Boost = 'time' | 'score';
export const BOOSTS: readonly Boost[] = ['time', 'score'];

export interface Bag {
  plays: number;
  time: number;
  score: number;
  /** お宝解放を受け取った日（端末のローカル日付） */
  giftDay: string | null;
}

const KEY = 'ishinSoloBag';
// 初めての人は広告なしで3回遊べる（チャージ1回分を最初に入れておく）
const FIRST: Bag = { plays: PLAYS_PER_AD, time: 0, score: 0, giftDay: null };

export const loadBag = (): Bag => {
  try {
    return { ...FIRST, ...(JSON.parse(localStorage.getItem(KEY) ?? '') as Partial<Bag>) };
  } catch {
    return FIRST;
  }
};
export const saveBag = (b: Bag) => { localStorage.setItem(KEY, JSON.stringify(b)); return b; };

const dayOf = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const giftReady = (b: Bag, now = new Date()) => b.giftDay !== dayOf(now);
export const claimGift = (b: Bag, now = new Date()) => saveBag({ ...b, giftDay: dayOf(now) });

export function untilTomorrow(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

/**
 * 毎日のお宝は、まだ持っていない中で一番レア度の低いものから選ぶ。
 * ★★★ はゲームの宝箱とかけら交換で狙うものにして、広告だけでコンプできないようにする
 */
export function pickGift(c: Collection, char: CharId | null): Treasure | null {
  const missing = TREASURES.filter((t) => !c.have[t.id]);
  const mine = missing.filter((t) => t.char === char && t.rarity < 3);
  const pool = mine.length ? mine : missing.filter((t) => t.rarity < 3);
  if (!pool.length) return null;
  const low = Math.min(...pool.map((t) => t.rarity));
  const candidates = pool.filter((t) => t.rarity === low);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export type AdResult = 'ok' | 'dismissed' | 'failed';

export async function watchAd(): Promise<AdResult> {
  if (!NATIVE) {
    await new Promise((r) => setTimeout(r, 1500));
    return 'ok';
  }
  try {
    await showAd();
    return 'ok';
  } catch (e) {
    if ((e as Error)?.message === 'dismissed') return 'dismissed';
    console.warn('ad', e);
    return 'failed';
  }
}
