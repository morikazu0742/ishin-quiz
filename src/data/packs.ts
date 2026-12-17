export type Question = readonly [text: string, options: readonly string[]];
export type Lock = 'free' | 'ad' | 'paid';
export interface Pack {
  id: 'base' | 'memo' | 'honne' | 'moshi';
  lock: Lock;
  /** アプリでは Play の価格表示で上書きされる */
  price?: string;
}

// 名前・説明・問題文は src/locales/<言語>/ にある
export const PACKS: Pack[] = [
  { id: 'base', lock: 'free' },
  { id: 'memo', lock: 'ad' },
  { id: 'honne', lock: 'paid', price: '¥160' },
  { id: 'moshi', lock: 'paid', price: '¥160' },
];

/** Play Console の商品IDと一致させる */
export const SKU: Record<string, string> = { honne: 'pack_honne', moshi: 'pack_moshi' };
