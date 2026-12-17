// Android アプリ（Capacitor）でだけ動く機能：リワード広告・課金・アプリ情報・戻るボタン。
// ブラウザで開いたときは NATIVE が false になり、画面側はデモの動きをする。
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';
import { PACKS, SKU, type Pack } from '../data/packs';

export const NATIVE = Capacitor.isNativePlatform();

// 有料パックの販売を始めるときに true にする（package.json に @capgo/native-purchases を戻すことも必要）。
// false の間は有料パックを「近日公開」と表示し、課金の処理は一切呼ばない
export const IAP_ENABLED = false;

// リワード広告ユニットID。ads-config.js（ビルド時に scripts/android-config.mjs が生成）から読む。
// 無ければ Google 公式のテスト用ID。本番IDはリリース用 workflow だけが入れる
declare global {
  interface Window {
    ISHIN_ADS?: { reward?: string };
  }
}
const AD_REWARD_ID = window.ISHIN_ADS?.reward || 'ca-app-pub-3940256099942544/5224354917';

export async function adInit() {
  if (!NATIVE) return;
  try {
    await AdMob.initialize();
  } catch (e) {
    console.warn('AdMob init', e);
  }
}

/** リワード広告を最後まで見たら resolve、途中で閉じたら Error('dismissed') で reject */
export function showAd(): Promise<void> {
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

/** Android の戻るボタン。登録すると WebView の標準動作（前のページへ／アプリ終了）は止まる */
export function onBackButton(fn: () => void): () => void {
  if (!NATIVE) return () => {};
  const h = App.addListener('backButton', fn);
  return () => { void h.then((x) => x.remove()); };
}
export const exitApp = () => { void App.exitApp(); };

// ---- 課金（@capgo/native-purchases）。IAP_ENABLED が false の間は呼ばれない ----
// プラグインはパッケージから import せず、名前で呼ぶ（販売開始まで package.json に入れないため）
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

/**
 * Play に記録されている購入から、有料パックの解放状態を作り直す（再インストール・機種変更でも復元される）。
 * 成功したら新しい解放状態を返す
 */
export async function syncPurchases(got: Record<string, number>): Promise<Record<string, number> | null> {
  if (!NATIVE) return null;
  try {
    const r = await NativePurchases.getPurchases({ productType: 'inapp' });
    const done = (r.purchases || []).filter((t) => t.purchaseState === undefined || t.purchaseState === '1');
    // 保留中だった支払いがあとで完了した分は、ここで承認する（3日以内に承認しないと Google が自動返金する）
    for (const t of done) {
      if (t.isAcknowledged === false && t.purchaseToken) {
        NativePurchases.acknowledgePurchase({ purchaseToken: t.purchaseToken }).catch((e) => console.warn('ack', e));
      }
    }
    const owned = new Set(done.map((t) => t.productIdentifier));
    const next = { ...got };
    for (const p of PACKS) {
      if (p.lock !== 'paid') continue;
      if (owned.has(SKU[p.id])) next[p.id] = 1;
      else delete next[p.id];
    }
    return next;
  } catch (e) {
    console.warn('getPurchases', e);
    return null;
  }
}

/** Play の価格表示（税込・現地通貨）。パックID → 価格 */
export async function loadPrices(): Promise<Record<string, string>> {
  if (!NATIVE) return {};
  try {
    const r = await NativePurchases.getProducts({ productIdentifiers: Object.values(SKU), productType: 'inapp' });
    const out: Record<string, string> = {};
    for (const pr of r.products || []) {
      const p = PACKS.find((x) => SKU[x.id] === pr.identifier);
      if (p && pr.priceString) out[p.id] = pr.priceString;
    }
    return out;
  } catch (e) {
    console.warn('getProducts', e);
    return {};
  }
}

export async function buy(p: Pack): Promise<'ok' | 'pending'> {
  const t = await NativePurchases.purchaseProduct({ productIdentifier: SKU[p.id], productType: 'inapp', quantity: 1 });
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
