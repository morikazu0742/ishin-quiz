import type { Question } from '../data/packs';

export const COLORS = ['#1fb5a8', '#ff5c6c'] as const;

export interface LogItem {
  question: string;
  answer: string;
  guess: string;
  ok: boolean;
  answerer: 0 | 1;
  guesser: 0 | 1;
}

export interface Game {
  names: [string, string];
  qs: Question[];
  i: number;
  /** null の間は答える番 */
  ans: number | null;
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

export const answererOf = (i: number) => (i % 2) as 0 | 1;
export const other = (p: 0 | 1) => (1 - p) as 0 | 1;

export function resultMessage(pct: number) {
  return pct >= 90 ? 'もはやテレパシー。最強の夫婦！'
    : pct >= 70 ? 'かなり通じ合ってます'
    : pct >= 50 ? 'まあまあ。伸びしろあり！'
    : pct >= 30 ? '意外な一面、発見できた？'
    : '今日から相手をもっと観察しよう';
}
