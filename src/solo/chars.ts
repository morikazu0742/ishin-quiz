export const CHARS = ['oji', 'eng', 'ol', 'jk', 'kid', 'univ', 'baa', 'tetsu', 'shizue', 'tokyo', 'kyoto', 'osaka', 'hokkaido', 'okinawa', 'rei', 'luna', 'haijima'] as const;
export type CharId = (typeof CHARS)[number];
/** 最後の相談者。レイとルナを見抜き名人で終えると現れ、問題はすべて専用 */
export const FINAL = 'haijima' satisfies CharId;
export type RegularId = Exclude<CharId, typeof FINAL>;

export const GROUPS = [
  { id: 'worker', chars: ['oji', 'eng', 'ol'] },
  { id: 'student', chars: ['jk', 'kid', 'univ'] },
  { id: 'elder', chars: ['baa', 'tetsu', 'shizue'] },
  { id: 'local', chars: ['tokyo', 'kyoto', 'osaka', 'hokkaido', 'okinawa'] },
  { id: 'mystery', chars: ['rei', 'luna', 'haijima'] },
] as const satisfies readonly { id: string; chars: readonly CharId[] }[];
export type GroupId = (typeof GROUPS)[number]['id'];
export const groupOf = (c: CharId): GroupId => GROUPS.find((g) => (g.chars as readonly CharId[]).includes(c))!.id;

export const HARD: readonly CharId[] = ['rei', 'luna', 'haijima'];
/** 遊ぶたびに広告を見てもらうキャラ */
export const LOCKED: readonly CharId[] = ['luna'];

export const CHAR_COLORS: Record<CharId, string> = {
  oji: '#4a6fa5',
  jk: '#ff7aa2',
  baa: '#9b7ede',
  kid: '#f39c32',
  rei: '#2f9e7a',
  luna: '#b0306a',
  tokyo: '#d94f3d',
  kyoto: '#c2185b',
  osaka: '#d9822b',
  hokkaido: '#3f8f4e',
  okinawa: '#1aa3c4',
  eng: '#56607a',
  ol: '#2f9fa0',
  univ: '#7cb342',
  tetsu: '#8d6e3f',
  shizue: '#c45ab3',
  haijima: '#7d7259',
};

// 答えの番号は言語に依存しないので、翻訳ファイルとは別に持つ（選択肢の並びは全言語で共通）
export const ANSWERS: Record<RegularId, number>[] = [
  { oji: 0, jk: 3, baa: 1, kid: 2, rei: 3, luna: 1, tokyo: 1, kyoto: 1, osaka: 0, hokkaido: 0, okinawa: 0, eng: 3, ol: 1, univ: 3, tetsu: 0, shizue: 1 },
  { oji: 0, jk: 1, baa: 3, kid: 2, rei: 3, luna: 2, tokyo: 1, kyoto: 3, osaka: 1, hokkaido: 0, okinawa: 3, eng: 2, ol: 1, univ: 0, tetsu: 0, shizue: 1 },
  { oji: 2, jk: 1, baa: 3, kid: 0, rei: 1, luna: 3, tokyo: 3, kyoto: 1, osaka: 0, hokkaido: 2, okinawa: 3, eng: 0, ol: 1, univ: 2, tetsu: 3, shizue: 1 },
  { oji: 1, jk: 3, baa: 0, kid: 2, rei: 3, luna: 2, tokyo: 0, kyoto: 2, osaka: 1, hokkaido: 1, okinawa: 1, eng: 3, ol: 0, univ: 1, tetsu: 3, shizue: 2 },
  { oji: 0, jk: 1, baa: 3, kid: 2, rei: 3, luna: 0, tokyo: 3, kyoto: 2, osaka: 0, hokkaido: 1, okinawa: 0, eng: 2, ol: 1, univ: 0, tetsu: 0, shizue: 1 },
  { oji: 0, jk: 1, baa: 2, kid: 3, rei: 2, luna: 1, tokyo: 0, kyoto: 1, osaka: 2, hokkaido: 0, okinawa: 1, eng: 1, ol: 0, univ: 3, tetsu: 2, shizue: 0 },
  { oji: 0, jk: 2, baa: 3, kid: 1, rei: 3, luna: 2, tokyo: 2, kyoto: 0, osaka: 2, hokkaido: 0, okinawa: 2, eng: 1, ol: 2, univ: 0, tetsu: 3, shizue: 2 },
  { oji: 3, jk: 2, baa: 1, kid: 0, rei: 2, luna: 1, tokyo: 0, kyoto: 2, osaka: 3, hokkaido: 0, okinawa: 2, eng: 2, ol: 1, univ: 0, tetsu: 3, shizue: 2 },
  { oji: 1, jk: 2, baa: 3, kid: 0, rei: 1, luna: 3, tokyo: 3, kyoto: 0, osaka: 2, hokkaido: 0, okinawa: 3, eng: 1, ol: 2, univ: 3, tetsu: 3, shizue: 0 },
  { oji: 2, jk: 1, baa: 3, kid: 0, rei: 0, luna: 3, tokyo: 0, kyoto: 1, osaka: 3, hokkaido: 2, okinawa: 2, eng: 3, ol: 1, univ: 0, tetsu: 2, shizue: 3 },
];

export interface SoloQuestion {
  q: string;
  o: string[];
  /** [ぼんやりした本当のヒント, タテマエ（ウソ）, はっきりした本当のヒント] */
  hints: Record<RegularId, [string, string, string]>;
  reasons: Record<RegularId, string>;
}

/** hints の中でウソ（タテマエ）が入っている位置 */
export const LIE = 1;
