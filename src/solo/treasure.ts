import { NATIVE } from '../lib/native';
import { CHARS, type CharId } from './chars';

export type Rarity = 1 | 2 | 3;

export interface Treasure {
  id: string;
  char: CharId;
  rarity: Rarity;
}

// 灰島のお礼の品はまだ無い
const IDS: Partial<Record<CharId, string[]>> = {
  oji: ['golf', 'cardcase', 'coffee', 'medicine', 'fan', 'familyphoto', 'trophy', 'diary'],
  jk: ['heartpin', 'lip', 'badge', 'tapioca', 'wordcards', 'purikura', 'silvertape', 'loveletter'],
  baa: ['umeboshi', 'readingglasses', 'teacup', 'scarf', 'radio', 'handmirror', 'pocketwatch', 'umepot'],
  kid: ['pillbug', 'card', 'marble', 'recorder', 'pudding', 'test100', 'bugbook', 'timecapsule'],
  rei: ['fountainpen', 'magnifier', 'draft', 'catmark', 'blackcoffee', 'firstedition', 'key', 'lastchapter'],
  luna: ['tarot', 'croissant', 'planisphere', 'candle', 'luckycat', 'crystalball', 'moonstone', 'scroll'],
  tokyo: ['okoshi', 'tenugui', 'chochin', 'melonpan', 'geta', 'kiriko', 'omamori', 'thankletter'],
  kyoto: ['kanzashi', 'yatsuhashi', 'wagasa', 'matcha', 'kyouchiwa', 'takamakura', 'okobo', 'owaraiticket'],
  osaka: ['ame', 'leopardpurse', 'takoyaki', 'harisen', 'kushikatsu', 'billiken', 'osakacastle', 'thankyou'],
  hokkaido: ['milkbottle', 'potato', 'corn', 'boots', 'cowbell', 'bearcarving', 'lavender', 'collar'],
  eng: ['energy', 'keyboard', 'rubberduck', 'gamepad', 'catphoto', 'firstcode', 'mvpbadge', 'indiegame'],
  ol: ['latte', 'planner', 'compact', 'pumps', 'idolticket', 'passport', 'watch', 'mentornote'],
  univ: ['cupnoodle', 'pick', 'shift', 'dumbbell', 'gecko', 'oldcd', 'tent', 'setlist'],
  tetsu: ['kanna', 'koma', 'bonsai', 'tokkuri', 'carpenterpencil', 'sumitsubo', 'birdcage', 'firsthouse'],
  shizue: ['danceshoes', 'featherfan', 'pearls', 'rouge', 'selfiestick', 'cruise', 'dancemedal', 'waltzphoto'],
  okinawa: ['sanshin', 'shisa', 'goya', 'andagi', 'starsand', 'tairyobata', 'ryukyuglass', 'pearl'],
};
const RARITY_BY_SLOT: Rarity[] = [1, 1, 1, 1, 1, 2, 2, 3];

export const TREASURES: Treasure[] = CHARS.flatMap((char) => (IDS[char] ?? []).map((id, k) => ({ id, char, rarity: RARITY_BY_SLOT[k] })));
export const treasuresOf = (char: CharId) => TREASURES.filter((t) => t.char === char);

export const SHARDS_PER_DUP: Record<Rarity, number> = { 1: 1, 2: 3, 3: 6 };
export const TRADE_COST: Record<Rarity, number> = { 1: 5, 2: 10, 3: 20 };

export interface Collection {
  have: Record<string, number>;
  shards: number;
}

const KEY = 'ishinSoloTreasure';

export const loadCollection = (): Collection => {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? '') as Collection;
    return { have: c.have ?? {}, shards: c.shards ?? 0 };
  } catch {
    return { have: {}, shards: 0 };
  }
};
const save = (c: Collection) => { localStorage.setItem(KEY, JSON.stringify(c)); return c; };

// かけら交換を試せるよう、テスト用のAPK（ストア版・Web以外）にだけ1回だけ配る
const TEST_SHARDS = 100;
const TEST_SHARDS_KEY = 'ishinTestShardsGiven';
if (NATIVE && import.meta.env.MODE !== 'release' && !localStorage.getItem(TEST_SHARDS_KEY)) {
  const c = loadCollection();
  save({ ...c, shards: c.shards + TEST_SHARDS });
  localStorage.setItem(TEST_SHARDS_KEY, '1');
}

export const owned = (c: Collection, char?: CharId) =>
  TREASURES.filter((t) => (!char || t.char === char) && c.have[t.id]).length;

const pickWeighted = (items: Treasure[], c: Collection) => {
  // 持っていないものを出やすくして「最後の1個が出ない」を減らす
  const weights = items.map((t) => (c.have[t.id] ? 1 : 3));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  return items.find((_, k) => (r -= weights[k]) < 0) ?? items[0];
};

/** 正解が多いほどレアが出やすい。全問正解は ★★★ 確定（持っていれば未所持の中で一番レアなもの） */
export function rollTreasure(c: Collection, char: CharId, hits: number, total: number): Treasure {
  const pool = treasuresOf(char);
  if (hits === total) {
    const missing = pool.filter((t) => !c.have[t.id]).sort((a, b) => b.rarity - a.rarity);
    return missing[0] ?? pool[pool.length - 1];
  }
  const rate = hits / total;
  const p3 = rate >= 0.8 ? 0.08 : 0.02;
  const p2 = 0.1 + rate * 0.4;
  const r = Math.random();
  const rarity: Rarity = r < p3 ? 3 : r < p3 + p2 ? 2 : 1;
  return pickWeighted(pool.filter((t) => t.rarity === rarity), c);
}

export function addTreasure(c: Collection, t: Treasure): { collection: Collection; isNew: boolean; shards: number } {
  const isNew = !c.have[t.id];
  const shards = isNew ? 0 : SHARDS_PER_DUP[t.rarity];
  const collection = save({ have: { ...c.have, [t.id]: (c.have[t.id] ?? 0) + 1 }, shards: c.shards + shards });
  return { collection, isNew, shards };
}

export function trade(c: Collection, t: Treasure): Collection {
  const cost = TRADE_COST[t.rarity];
  if (c.have[t.id] || c.shards < cost) return c;
  return save({ have: { ...c.have, [t.id]: 1 }, shards: c.shards - cost });
}
