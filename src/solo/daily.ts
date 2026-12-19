import { ANSWERS, CHARS, FINAL, LIE, LOCKED, type CharId } from './chars';

/** キャラ専用問題の答え（各言語の daily.json の own と同じ並び） */
export const OWN_ANSWERS: Partial<Record<CharId, number[]>> = {
  oji: [2, 1, 0, 3, 2, 3, 0, 0],
  eng: [0, 0, 1, 0, 0, 0, 1, 2],
  ol: [0, 0, 0, 1, 1, 0, 3, 1],
  jk: [2, 0, 1, 0, 1, 1, 1, 0],
  kid: [1, 2, 3, 0, 0, 2, 1, 0],
  univ: [0, 1, 0, 0, 1, 2, 0, 0],
  baa: [1, 3, 1, 1, 1, 0, 2, 2],
  tetsu: [0, 0, 1, 2, 0, 1, 0, 3],
  shizue: [1, 0, 0, 0, 0, 0, 2, 0],
  tokyo: [1, 3, 0, 3, 0, 0, 2, 1],
  kyoto: [3, 1, 0, 0, 2, 0, 1, 1],
  osaka: [0, 2, 1, 1, 2, 1, 0, 0],
  hokkaido: [1, 1, 3, 0, 2, 0, 0, 3],
  okinawa: [3, 2, 2, 3, 0, 3, 1, 0],
  rei: [1, 0, 0, 2, 2, 3, 1, 2],
  haijima: [2, 2, 2, 2, 1, 1, 0, 2, 0, 0],
};

export interface OwnQuestion {
  q: string;
  o: string[];
  /** [ぼんやりした本当のヒント, タテマエ（ウソ）, はっきりした本当のヒント] */
  hints: [string, string, string];
  reason: string;
}

const KEY = 'ishinSoloDaily';
const OWN_PER_DAY = 3;
const COMMON_PER_DAY = 2;

// 広告キャラは毎回広告のまま残すので、デイリーには出さない
const DAILY_CHARS = CHARS.filter((c) => c !== FINAL && !LOCKED.includes(c) && OWN_ANSWERS[c]);

// サーバーを使わずに全員同じ問題を出すため、端末の日付だけから決まる乱数を使う
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(xs: readonly T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** 端末のローカル日付での通し日数。日付が変わる時刻は各自の 0 時 */
export const dayNumber = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

/** 全キャラを一巡するまで同じキャラが出ないよう、周期ごとに並べ替えて順に出す */
export function dailyChar(day = dayNumber()): CharId {
  const n = DAILY_CHARS.length;
  const order = seededShuffle(DAILY_CHARS, mulberry32(Math.floor(day / n) * 7919 + 17));
  return order[day % n];
}

export interface DailyRound {
  q: number;
  own: boolean;
  order: number[];
  hints: number[];
}

export function dailyRounds(day = dayNumber()): DailyRound[] {
  const char = dailyChar(day);
  const rand = mulberry32(day * 2654435761);
  const own = seededShuffle(range(OWN_ANSWERS[char]!.length), rand).slice(0, OWN_PER_DAY).map((q) => ({ q, own: true }));
  const common = seededShuffle(range(ANSWERS.length), rand).slice(0, COMMON_PER_DAY).map((q) => ({ q, own: false }));
  return seededShuffle([...own, ...common], rand).map((x) => {
    const hints = [0, 2];
    hints.splice(Math.floor(rand() * 3), 0, LIE);
    return { ...x, order: seededShuffle(range(4), rand), hints };
  });
}

export interface DailyRecord {
  day: number;
  score: number;
  hits: number;
  total: number;
  streak: number;
}

export function loadDaily(): DailyRecord | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as DailyRecord | null;
  } catch {
    return null;
  }
}

export function saveDaily(score: number, hits: number, total: number, day = dayNumber()): DailyRecord {
  const prev = loadDaily();
  if (prev?.day === day) return prev;
  const rec = { day, score, hits, total, streak: prev?.day === day - 1 ? prev.streak + 1 : 1 };
  localStorage.setItem(KEY, JSON.stringify(rec));
  return rec;
}

/** 昨日も遊んでいれば連続日数を保ったまま表示する */
export const currentStreak = (rec: DailyRecord | null, day = dayNumber()) => (rec && rec.day >= day - 1 ? rec.streak : 0);

export const playedToday = (day = dayNumber()) => loadDaily()?.day === day;

const OPENED = 'ishinOpenedDay';
/** 今日はじめての起動なら true。呼んだ時点で今日を開いた日として記録する */
export function firstOpenToday(day = dayNumber()) {
  const prev = localStorage.getItem(OPENED);
  localStorage.setItem(OPENED, String(day));
  return prev !== String(day);
}
