// ブラウザでは NATIVE が false になり、画面側はデモの動きをする
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';
import type { Pack } from '../data/packs';
import { getPacks } from './content';

export const NATIVE = Capacitor.isNativePlatform();

// 販売開始時に true にし、@capgo/native-purchases を package.json に戻す。
// 個人アカウントで課金すると住所が公開されるため、初回リリースは広告のみ
export const IAP_ENABLED = false;

const AD_REWARD_ID = import.meta.env.VITE_ADMOB_REWARD_ID;

export async function adInit() {
  if (!NATIVE) return;
  try {
    await AdMob.initialize();
  } catch (e) {
    console.warn('AdMob init', e);
  }
}

/** 途中で閉じたら Error('dismissed') で reject */
export function showAd(): Promise<void> {
  // オフラインだと SDK が諦めるまで約20秒待たされるので、すぐ失敗にする
  if (!navigator.onLine) return Promise.reject(new Error('offline'));
  return new Promise((ok, ng) => {
    let rewarded = false;
    const hs: Promise<PluginListenerHandle>[] = [];
    const clear = () => hs.forEach((h) => h.then((x) => x.remove()));
    const done = (v: boolean) => {
      clear();
      if (v) ok();
      else ng(new Error('dismissed'));
    };
    hs.push(AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { rewarded = true; }));
    hs.push(AdMob.addListener(RewardAdPluginEvents.Dismissed, () => done(rewarded)));
    hs.push(AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => done(false)));
    AdMob.prepareRewardVideoAd({ adId: AD_REWARD_ID })
      .then(() => AdMob.showRewardVideoAd())
      .then(() => { rewarded = true; })
      .catch((e) => { clear(); ng(e); });
  });
}

export async function appVersionLabel(): Promise<string | null> {
  if (!NATIVE) return null;
  try {
    const r = await App.getInfo();
    return r.version ? r.version + (r.build ? ' (' + r.build + ')' : '') : null;
  } catch {
    return null;
  }
}

/** 登録すると WebView 標準の戻る動作（履歴を戻る／アプリ終了）は無効になる */
export function onBackButton(fn: () => void): () => void {
  if (!NATIVE) return () => {};
  const h = App.addListener('backButton', fn);
  return () => { void h.then((x) => x.remove()); };
}
export const exitApp = () => { void App.exitApp(); };

// 販売開始までプラグインを package.json に入れないので、import せず名前で呼ぶ
interface Purchase {
  productIdentifier: string;
  purchaseToken?: string;
  purchaseState?: string;
  isAcknowledged?: boolean;
}
interface NativePurchasesPlugin {
  getPurchases(o: { productType: 'inapp' }): Promise<{ purchases?: Purchase[] }>;
  acknowledgePurchase(o: { purchaseToken: string }): Promise<void>;
  getProducts(o: { productIdentifiers: string[]; productType: 'inapp' }): Promise<{ products?: { identifier: string; priceString?: string }[] }>;
  purchaseProduct(o: { productIdentifier: string; productType: 'inapp'; quantity: number }): Promise<Purchase>;
  restorePurchases(): Promise<void>;
}
const NativePurchases = registerPlugin<NativePurchasesPlugin>('NativePurchases');

/** Play の購入履歴から解放状態を作り直す（再インストール・機種変更でも復元するため） */
export async function syncPurchases(got: Record<string, number>): Promise<Record<string, number> | null> {
  if (!NATIVE) return null;
  try {
    const r = await NativePurchases.getPurchases({ productType: 'inapp' });
    const done = (r.purchases || []).filter((t) => t.purchaseState === undefined || t.purchaseState === '1');
    // 保留後に完了した支払いはここで承認する（3日以内に承認しないと自動返金される）
    for (const t of done) {
      if (t.isAcknowledged === false && t.purchaseToken) {
        NativePurchases.acknowledgePurchase({ purchaseToken: t.purchaseToken }).catch((e) => console.warn('ack', e));
      }
    }
    const owned = new Set(done.map((t) => t.productIdentifier));
    const next = { ...got };
    for (const p of getPacks()) {
      if (p.lock !== 'paid' || !p.sku) continue;
      if (owned.has(p.sku)) next[p.id] = 1;
      else delete next[p.id];
    }
    return next;
  } catch (e) {
    console.warn('getPurchases', e);
    return null;
  }
}

export async function loadPrices(): Promise<Record<string, string>> {
  if (!NATIVE) return {};
  try {
    const skus = getPacks().flatMap((p) => p.sku ?? []);
    if (!skus.length) return {};
    const r = await NativePurchases.getProducts({ productIdentifiers: skus, productType: 'inapp' });
    const out: Record<string, string> = {};
    for (const pr of r.products || []) {
      const p = getPacks().find((x) => x.sku === pr.identifier);
      if (p && pr.priceString) out[p.id] = pr.priceString;
    }
    return out;
  } catch (e) {
    console.warn('getProducts', e);
    return {};
  }
}

export async function buy(p: Pack): Promise<'ok' | 'pending'> {
  if (!p.sku) throw new Error(`no sku: ${p.id}`);
  const t = await NativePurchases.purchaseProduct({ productIdentifier: p.sku, productType: 'inapp', quantity: 1 });
  // purchaseState: '1'=購入済み, '2'=保留中（コンビニ払いなど）
  if (t && t.purchaseState && t.purchaseState !== '1') return 'pending';
  return 'ok';
}

export async function restorePurchases() {
  try {
    await NativePurchases.restorePurchases();
  } catch (e) {
    console.warn('restore', e);
  }
}
