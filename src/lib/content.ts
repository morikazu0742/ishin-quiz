import { useSyncExternalStore } from 'react';
import i18n, { LANGUAGES } from '../i18n';
import { BUNDLED_PACKS, type Lock, type Pack } from '../data/packs';

/** Firestore の packs/{id} の形。scripts/publish-questions.mjs が書き込む */
interface RemotePack extends Pack {
  order: number;
  hidden?: boolean;
  locales: Record<string, { name: string; desc: string; questions: { q: string; o: string[] }[] }>;
}

const CACHE_KEY = 'ishinContent';
const REFRESH_MS = 6 * 60 * 60 * 1000;

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const LOCKS: readonly string[] = ['free', 'ad', 'paid'] satisfies Lock[];

// 壊れたデータで起動できなくならないよう、形が違うものは捨てる
function parse(id: string, d: Record<string, unknown>): RemotePack | null {
  if (!LOCKS.includes(d.lock as string) || typeof d.locales !== 'object' || !d.locales) return null;
  const locales: RemotePack['locales'] = {};
  for (const [lang, v] of Object.entries(d.locales as Record<string, RemotePack['locales'][string]>)) {
    const qs = Array.isArray(v?.questions)
      ? v.questions.filter((x) => typeof x?.q === 'string' && Array.isArray(x.o) && x.o.length === 4 && x.o.every((o) => typeof o === 'string'))
      : [];
    if (typeof v?.name === 'string' && typeof v.desc === 'string' && qs.length) locales[lang] = { name: v.name, desc: v.desc, questions: qs };
  }
  return {
    id,
    lock: d.lock as Lock,
    order: typeof d.order === 'number' ? d.order : 0,
    hidden: d.hidden === true,
    ...(typeof d.price === 'string' && { price: d.price }),
    ...(typeof d.sku === 'string' && { sku: d.sku }),
    locales,
  };
}

function apply(remote: RemotePack[]): Pack[] {
  for (const p of remote) {
    for (const [lang, l] of Object.entries(p.locales)) {
      if (!(LANGUAGES as readonly string[]).includes(lang)) continue;
      i18n.addResource(lang, 'ui', `packs.${p.id}.name`, l.name);
      i18n.addResource(lang, 'ui', `packs.${p.id}.desc`, l.desc);
      // deep=false: 配列を要素ごとに混ぜず、パック単位で置き換える
      i18n.addResourceBundle(lang, 'questions', { [p.id]: l.questions.map((x) => [x.q, x.o]) }, false, true);
    }
  }
  return remote
    .filter((p) => !p.hidden && i18n.exists(p.id, { ns: 'questions' }))
    .sort((a, b) => a.order - b.order)
    .map(({ id, lock, price, sku }) => ({ id, lock, price, sku }));
}

function readCache(): { at: number; packs: RemotePack[] } | null {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
  } catch {
    return null;
  }
}

const cached = readCache();
const fromCache = cached?.packs.length ? apply(cached.packs) : [];
let packs: Pack[] = fromCache.length ? fromCache : BUNDLED_PACKS;
const listeners = new Set<() => void>();

export const getPacks = () => packs;

export function usePacks() {
  return useSyncExternalStore((fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, getPacks);
}

/** オフラインや未設定のときは何もしない（同梱か前回取得した問題のまま） */
export async function refreshContent() {
  if (!firebaseConfig.projectId || (cached && Date.now() - cached.at < REFRESH_MS)) return;
  try {
    const [{ initializeApp }, { getFirestore, getDocs, collection }] = await Promise.all([
      import('firebase/app'),
      import('firebase/firestore/lite'),
    ]);
    const snap = await getDocs(collection(getFirestore(initializeApp(firebaseConfig)), 'packs'));
    const remote = snap.docs.map((d) => parse(d.id, d.data())).filter((p) => p !== null);
    const next = apply(remote);
    if (!next.length) return;
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), packs: remote }));
    packs = next;
    listeners.forEach((fn) => fn());
  } catch (e) {
    console.warn('content', e);
  }
}
