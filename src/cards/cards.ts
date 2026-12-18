export type Tier = 0 | 1 | 2 | 3 | 4;

export const TIER_MIN = [0, 40, 60, 80, 100] as const;

export const CARDS_BY_TIER: Record<Tier, readonly string[]> = {
  0: ['arrows', 'umbrellas', 'trains', 'compass'],
  1: ['nikuman', 'earphones', 'bridge', 'exchangediary'],
  2: ['mugs', 'sneakers', 'highfive', 'straws'],
  3: ['stringphone', 'puzzle', 'mirrorstars', 'keys'],
  4: ['bubbles', 'goaltape', 'shootingstar', 'goldheart'],
};

export const ALL_CARDS = Object.values(CARDS_BY_TIER).flat();

export const tierOf = (pct: number) => (TIER_MIN.filter((min) => pct >= min).length - 1) as Tier;
export const tierOfCard = (id: string) => (Object.keys(CARDS_BY_TIER).map(Number) as Tier[]).find((t) => CARDS_BY_TIER[t].includes(id))!;

const KEY = 'ishinCards';

export type Album = Record<string, number>;

export const loadAlbum = (): Album => {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '') as Album) ?? {};
  } catch {
    return {};
  }
};

export interface Pull {
  id: string;
  tier: Tier;
  isNew: boolean;
}

/** 持っていないカードを3倍出やすくする */
export function drawCard(pct: number, album = loadAlbum()): Pull {
  const tier = tierOf(pct);
  const pool = CARDS_BY_TIER[tier].flatMap((id) => (album[id] ? [id] : [id, id, id]));
  const id = pool[Math.floor(Math.random() * pool.length)];
  const isNew = !album[id];
  localStorage.setItem(KEY, JSON.stringify({ ...album, [id]: (album[id] ?? 0) + 1 }));
  return { id, tier, isNew };
}
