import type { CharId } from './chars';

/** エピソード（相談の背景→10問→真相）があるキャラ。並びが相談記録の番号になる */
export const EPISODES: readonly CharId[] = [
  'oji', 'ol', 'jk', 'kid', 'okinawa', 'univ', 'tokyo', 'kyoto',
  'eng', 'luna', 'hokkaido', 'baa', 'osaka', 'tetsu', 'rei', 'shizue',
];
/** 真相にたどり着くのに必要な正解数 */
export const TRUTH_HITS = 7;

export type Speaker = 'narr' | 'yomi' | 'guest' | 'confess';
export type Line = [Speaker, string];
export interface Episode {
  title: string;
  intro: Line[];
  truth: Line[];
  note: string;
}

const KEY = 'ishinEpisodes';

const load = (): Partial<Record<CharId, true>> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
};

export const hasEpisode = (c: CharId) => EPISODES.includes(c);
export const solved = (c: CharId) => !!load()[c];
export const markSolved = (c: CharId) => localStorage.setItem(KEY, JSON.stringify({ ...load(), [c]: true }));
