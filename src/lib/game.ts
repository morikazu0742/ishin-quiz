import type { Question } from '../data/packs';

/** プレイヤー1・2の色 */
export const COLORS = ['#1fb5a8', '#ff5c6c'] as const;

export interface LogItem {
  /** 問題文 */
  q: string;
  /** 答えた人の答え */
  a: string;
  /** 予想した人の予想 */
  g: string;
  ok: boolean;
  /** 答えた人 */
  p: 0 | 1;
  /** 予想した人 */
  gu: 0 | 1;
}

export interface Game {
  names: [string, string];
  qs: Question[];
  /** 今の問題番号（0から） */
  i: number;
  /** 答える人が選んだ選択肢。null なら答える番 */
  ans: number | null;
  /** 予想した選択肢。null ならまだ予想していない */
  guess: number | null;
  hits: [number, number];
  log: LogItem[];
}

export function shuffle<T>(a: readonly T[]): T[] {
  const b = a.slice();
  for (let k = b.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [b[k], b[j]] = [b[j], b[k]];
  }
  return b;
}

/** i 問目で答える人（交代制） */
export const answererOf = (i: number) => (i % 2) as 0 | 1;
export const other = (p: 0 | 1) => (1 - p) as 0 | 1;

export function resultMessage(pct: number) {
  return pct >= 90 ? 'もはやテレパシー。最強の夫婦！'
    : pct >= 70 ? 'かなり通じ合ってます'
    : pct >= 50 ? 'まあまあ。伸びしろあり！'
    : pct >= 30 ? '意外な一面、発見できた？'
    : '今日から相手をもっと観察しよう';
}
