import bundled from './packs.json';

export type Question = readonly [text: string, options: readonly string[]];
export type Lock = 'free' | 'ad' | 'paid';
export interface Pack {
  id: string;
  lock: Lock;
  /** アプリでは Play の価格表示で上書きされる */
  price?: string;
  /** Play Console の商品ID */
  sku?: string;
}

// 名前・説明・問題文は src/locales/<言語>/ にあり、Firestore に新しい版があれば差し替わる（src/lib/content.ts）
export const BUNDLED_PACKS = bundled as Pack[];
