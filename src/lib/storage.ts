// キー名と形式は旧版と同じ。変えるとアップデート時に保存データが消える
export type Theme = 'auto' | 'light' | 'dark';

function get(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function set(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
  }
}
function getJson<T>(key: string): T | null {
  try {
    return JSON.parse(get(key) || 'null') as T | null;
  } catch {
    return null;
  }
}

export const loadNames = (): [string, string] | null => {
  const s = getJson<{ a?: string; b?: string }>('ishin');
  return s ? [s.a ?? '', s.b ?? ''] : null;
};
export const saveNames = (a: string, b: string) => set('ishin', JSON.stringify({ a, b }));

export const loadPacks = (): Record<string, number> => getJson<Record<string, number>>('ishinPacks') || {};
export const savePacks = (got: Record<string, number>) => set('ishinPacks', JSON.stringify(got));

export const loadMute = () => get('ishinMute') === '1';
export const saveMute = (m: boolean) => set('ishinMute', m ? '1' : '0');

export const loadTheme = (): Theme => {
  const t = get('ishinTheme');
  return t === 'light' || t === 'dark' ? t : 'auto';
};
export const saveTheme = (t: Theme) => set('ishinTheme', t);

// 旧版から更新した人は初めてではないので、遊んだ形跡が1つでもあれば済みとみなす
const PLAYED_KEYS = ['ishinOnboarded', 'ishin', 'ishinPacks', 'ishinSoloChar', 'ishinSoloTreasure', 'ishinSoloScoreByChar', 'ishinCards'];
export const isFirstRun = () => PLAYED_KEYS.every((k) => get(k) === null);
export const saveOnboarded = () => set('ishinOnboarded', '1');
