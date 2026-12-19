import type { CharId } from './chars';

/** エピソード（相談の背景→10問→真相）があるキャラ。並びが相談記録の番号になる */
export const EPISODES: readonly CharId[] = [
  'oji', 'ol', 'jk', 'kid', 'okinawa', 'univ', 'tokyo', 'kyoto',
  'eng', 'luna', 'hokkaido', 'baa', 'osaka', 'tetsu', 'rei', 'shizue',
  'haijima',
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

/** 灰島の回のヨミの表情（yomi-duel.png のコマ: 0にらむ 1考える 2指さす 3笑う 4目を閉じる）。行ごと、全言語共通 */
export const DUEL_POSES: Record<'intro' | 'truth', number[]> = {
  intro: [0, 0, 0, 0, 4],
  truth: [2, 2, 1, 1, 1, 0, 0, 4, 4, 3, 4, 4, 3],
};
/** 同じく灰島の表情（haijima-sketch.png のコマ: 0,1描く 2見せる 3動揺 4目を伏せる） */
export const SKETCH_POSES: Record<'intro' | 'truth', number[]> = {
  intro: [0, 1, 0, 1, 0],
  truth: [3, 3, 2, 2, 3, 4, 4],
};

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
