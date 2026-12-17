export const CHARS = ['oji', 'jk', 'baa', 'kid'] as const;
export type CharId = (typeof CHARS)[number];

export const CHAR_COLORS: Record<CharId, string> = {
  oji: '#4a6fa5',
  jk: '#ff7aa2',
  baa: '#9b7ede',
  kid: '#f39c32',
};

// 答えの番号は言語に依存しないので、翻訳ファイルとは別に持つ（選択肢の並びは全言語で共通）
export const ANSWERS: Record<CharId, number>[] = [
  { oji: 0, jk: 3, baa: 1, kid: 2 },
  { oji: 0, jk: 1, baa: 3, kid: 2 },
  { oji: 2, jk: 1, baa: 3, kid: 0 },
  { oji: 1, jk: 3, baa: 0, kid: 2 },
  { oji: 0, jk: 1, baa: 3, kid: 2 },
  { oji: 0, jk: 1, baa: 2, kid: 3 },
  { oji: 0, jk: 2, baa: 3, kid: 1 },
  { oji: 3, jk: 2, baa: 1, kid: 0 },
  { oji: 1, jk: 2, baa: 3, kid: 0 },
  { oji: 2, jk: 1, baa: 3, kid: 0 },
];

export interface SoloQuestion {
  q: string;
  o: string[];
  hints: Record<CharId, string>;
  reasons: Record<CharId, string>;
}
