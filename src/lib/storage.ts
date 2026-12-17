// 端末に保存する設定。キー名と形式は旧版（www/index.html）と同じなので、アップデートしてもデータが引き継がれる
//   ishin       {"a":"夫","b":"妻"}  プレイヤー名
//   ishinPacks  {"memo":1}           解放済みパック
//   ishinMute   "1" | "0"            効果音オフ
//   ishinTheme  "auto"|"light"|"dark"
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
    /* 保存できない環境では何もしない */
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
