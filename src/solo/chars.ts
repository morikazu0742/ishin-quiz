export const CHARS = ['oji', 'jk', 'baa', 'kid', 'rei', 'luna'] as const;
export type CharId = (typeof CHARS)[number];

export const HARD: readonly CharId[] = ['rei', 'luna'];
/** 遊ぶたびに広告を見てもらうキャラ */
export const LOCKED: readonly CharId[] = ['luna'];

export const CHAR_COLORS: Record<CharId, string> = {
  oji: '#4a6fa5',
  jk: '#ff7aa2',
  baa: '#9b7ede',
  kid: '#f39c32',
  rei: '#2f9e7a',
  luna: '#b0306a',
};

// 答えの番号は言語に依存しないので、翻訳ファイルとは別に持つ（選択肢の並びは全言語で共通）
export const ANSWERS: Record<CharId, number>[] = [
  { oji: 0, jk: 3, baa: 1, kid: 2, rei: 3, luna: 1 },
  { oji: 0, jk: 1, baa: 3, kid: 2, rei: 3, luna: 2 },
  { oji: 2, jk: 1, baa: 3, kid: 0, rei: 1, luna: 3 },
  { oji: 1, jk: 3, baa: 0, kid: 2, rei: 3, luna: 2 },
  { oji: 0, jk: 1, baa: 3, kid: 2, rei: 3, luna: 0 },
  { oji: 0, jk: 1, baa: 2, kid: 3, rei: 2, luna: 1 },
  { oji: 0, jk: 2, baa: 3, kid: 1, rei: 3, luna: 2 },
  { oji: 3, jk: 2, baa: 1, kid: 0, rei: 2, luna: 1 },
  { oji: 1, jk: 2, baa: 3, kid: 0, rei: 1, luna: 3 },
  { oji: 2, jk: 1, baa: 3, kid: 0, rei: 0, luna: 3 },
];

export interface SoloQuestion {
  q: string;
  o: string[];
  /** [ぼんやりした本当のヒント, タテマエ（ウソ）, はっきりした本当のヒント] */
  hints: Record<CharId, [string, string, string]>;
  reasons: Record<CharId, string>;
}

/** hints の中でウソ（タテマエ）が入っている位置 */
export const LIE = 1;
