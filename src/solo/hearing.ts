import type { TFunction } from 'i18next';
import type { CharId } from './chars';

export interface HearingQuestion {
  /** ヨミと相談者のやりとり。相談者（guest）の発言がちょうど6つで、そのうち1つがタテマエ */
  chat: ['yomi' | 'guest', string][];
  /** タテマエを見抜いたあと、相談者が切り出す今の悩み */
  topic: string;
  /** ヨミの「あんたは…」に続く問い */
  ask: string;
  /** 選択肢。正解はいつも先頭で、表示順は毎回まぜる */
  o: string[];
  reason: string;
}

/** 相談者の6つの発言のうち、タテマエが何番目か（言語に依存しないので翻訳とは別に持つ） */
export const HEARING_LIES: Partial<Record<CharId, number[]>> = {
  oji: [2, 1, 3, 4, 0, 2, 5, 1, 1, 4],
};

/** 2フェーズの相談（タテマエ見抜き→トゥルースヒアリング）の文章がある相談者か。まだの言語では従来の形で遊ぶ */
export const hearingOf = (t: TFunction<'solo'>, c: CharId): HearingQuestion[] | null => {
  const qs = t(`hearing.${c}`, { returnObjects: true, defaultValue: null });
  return HEARING_LIES[c] && Array.isArray(qs) ? (qs as HearingQuestion[]) : null;
};

export const BASE_FEE = 100;
export const SPOT_FEE = 50;
const SPOT_SPEED_MAX = 50;
const TRUTH_SPEED_MAX = 100;
/** 早さの料金が0になるまでの秒数。制限時間はないので、ゆっくり考えても料金が減るだけ */
const SPEED_WINDOW_S = 20;

const speed = (ms: number, max: number, stretch: number) => max * Math.max(0, 1 - ms / (SPEED_WINDOW_S * stretch * 1000));

/** [基本料, ヒアリングの早さ, タテマエ見抜き料, 見抜きの早さ] */
export const hearingParts = (hit: boolean, caught: boolean, spotMs: number, pickMs: number, mult: number, stretch: number) =>
  [
    hit ? BASE_FEE : 0,
    hit ? speed(pickMs, TRUTH_SPEED_MAX, stretch) : 0,
    caught ? SPOT_FEE : 0,
    caught ? speed(spotMs, SPOT_SPEED_MAX, stretch) : 0,
  ].map((v) => Math.round(v * mult));
