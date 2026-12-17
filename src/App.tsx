import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageModal, PackModal, Toast } from './components/Modal';
import { PACKS, type Pack } from './data/packs';
import { answererOf, other, shuffle, type Game } from './lib/game';
import {
  IAP_ENABLED, NATIVE, adInit, appVersionLabel, exitApp, loadPrices, onBackButton, restorePurchases, syncPurchases,
} from './lib/native';
import { SE, setMuted } from './lib/sound';
import {
  loadMute, loadNames, loadPacks, loadTheme, saveMute, saveNames, savePacks, saveTheme, type Theme,
} from './lib/storage';
import { Help } from './screens/Help';
import { Pass } from './screens/Pass';
import { Play } from './screens/Play';
import { Result } from './screens/Result';
import { Settings } from './screens/Settings';
import { Title } from './screens/Title';

type Screen = 'title' | 'play' | 'pass' | 'res' | 'set' | 'help';
type Modal =
  | { type: 'msg'; title: string; text: string }
  | { type: 'pack'; pack: Pack }
  | null;

const FIRST_TURN = '自分の答えを選ぶ番です';

export function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [helpFrom, setHelpFrom] = useState<'title' | 'set'>('title');

  // タイトル画面の入力
  const [names, setNames] = useState<[string, string]>(() => loadNames() ?? ['夫', '妻']);
  const [len, setLen] = useState(10);
  const [sel, setSel] = useState('base');
  const [got, setGot] = useState<Record<string, number>>(loadPacks);
  const [prices, setPrices] = useState<Record<string, string>>({});

  // 設定
  const [muted, setMutedState] = useState(loadMute);
  const [theme, setThemeState] = useState<Theme>(loadTheme);
  const [version, setVersion] = useState(__APP_VERSION__);

  // ゲームの進行
  const [game, setGame] = useState<Game | null>(null);
  const [passTo, setPassTo] = useState<{ p: 0 | 1; sub: string }>({ p: 0, sub: FIRST_TURN });

  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const busy = useRef(false);

  const own = useCallback(
    (p: Pack) => p.lock === 'free' || (!!got[p.id] && (p.lock !== 'paid' || IAP_ENABLED)),
    [got],
  );
  const updateGot = (next: Record<string, number>) => { setGot(next); savePacks(next); };

  // 画面が変わったら一番上から表示
  useEffect(() => { window.scrollTo(0, 0); }, [screen, passTo]);

  // テーマ（自動のときは端末の設定に従う）
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => { setMuted(muted); saveMute(muted); }, [muted]);

  // アプリ起動時：広告の準備、バージョン表示、（販売中なら）購入の同期
  useEffect(() => {
    if (!NATIVE) return;
    void adInit();
    void appVersionLabel().then((v) => { if (v) setVersion(v); });
    if (IAP_ENABLED) {
      void loadPrices().then(setPrices);
      void syncPurchases(loadPacks()).then((next) => { if (next) updateGot(next); });
    }
  }, []);

  // ---- 画面移動 ----
  const openSettings = () => { SE.tap(); setScreen('set'); };
  const openHelp = (from: 'title' | 'set') => { SE.tap(); setHelpFrom(from); setScreen('help'); };
  const closeSub = () => { SE.tap(); setScreen(screen === 'help' ? helpFrom : 'title'); };
  const toTitle = () => { SE.tap(); setGame((g) => g && { ...g, ans: null, guess: null }); setScreen('title'); };

  const pass = (p: 0 | 1, sub: string) => { setPassTo({ p, sub }); setScreen('pass'); SE.pass(); };

  // ---- タイトル ----
  const pickPack = (p: Pack) => {
    SE.tap();
    if (own(p)) setSel(p.id);
    else openPack(p);
  };
  const openPack = (p: Pack) => {
    if (p.lock === 'paid' && !IAP_ENABLED) {
      setModal({ type: 'msg', title: p.name, text: p.d + '。ただいま準備中です。もうしばらくお待ちください。' });
    } else {
      setModal({ type: 'pack', pack: p });
    }
  };
  const unlock = (p: Pack) => {
    SE.unlock();
    updateGot({ ...got, [p.id]: 1 });
    setSel(p.id);
    setModal(null);
  };
  const restore = async () => {
    if (!NATIVE || busy.current) return;
    busy.current = true;
    SE.tap();
    const before = PACKS.filter(own).length;
    await restorePurchases();
    const next = await syncPurchases(got);
    busy.current = false;
    if (next) updateGot(next);
    const after = next ? PACKS.filter((p) => p.lock === 'free' || (!!next[p.id] && (p.lock !== 'paid' || IAP_ENABLED))).length : before;
    setModal({
      type: 'msg',
      title: '購入の復元',
      text: !next ? 'Google Play に接続できませんでした。通信を確認して、もう一度お試しください。'
        : after - before > 0 ? '購入済みのパックを復元しました。' : '復元できる購入は見つかりませんでした。',
    });
  };
  const start = () => {
    const n: [string, string] = [names[0].trim() || 'プレイヤー1', names[1].trim() || 'プレイヤー2'];
    saveNames(n[0], n[1]);
    const pk = PACKS.find((p) => p.id === sel)!;
    if (!own(pk)) { openPack(pk); return; }
    const qs = shuffle(pk.qs).slice(0, Math.min(len, pk.qs.length));
    SE.start();
    setGame({ names: n, qs, i: 0, ans: null, guess: null, hits: [0, 0], log: [] });
    pass(0, FIRST_TURN);
  };

  // ---- プレイ ----
  const pick = (k: number) => {
    if (!game) return;
    const { i, ans, qs } = game;
    const p = answererOf(i);
    if (ans === null) {
      // 答える番：選んだら相手に渡す
      SE.tap();
      setGame({ ...game, ans: k });
      pass(other(p), game.names[p] + 'さんの答えを当てる番です');
      return;
    }
    // 予想する番：答え合わせ
    const g = other(p);
    const ok = k === ans;
    if (ok) SE.ok(); else SE.ng();
    const hits: [number, number] = [...game.hits];
    if (ok) hits[g]++;
    const log = [...game.log, { q: qs[i][0], a: qs[i][1][ans], g: qs[i][1][k], ok, p, gu: g }];
    setGame({ ...game, guess: k, hits, log });
  };
  const next = () => {
    if (!game) return;
    const i = game.i + 1;
    if (i < game.qs.length) {
      setGame({ ...game, i, ans: null, guess: null });
      pass(answererOf(i), FIRST_TURN);
    } else {
      setGame({ ...game, ans: null, guess: null });
      setScreen('res');
      const pct = Math.round(((game.hits[0] + game.hits[1]) / game.qs.length) * 100);
      SE.fan(pct);
    }
  };

  // ---- Android の戻るボタン ----
  const toastTimer = useRef(0);
  const backAt = useRef(0);
  const showToast = (t: string) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2000);
  };
  const onBack = () => {
    // 広告・購入のポップアップ：閉じる（広告の読み込み中や購入処理中は何もしない）
    if (modal) { if (!busy.current) { SE.tap(); setModal(null); } return; }
    // プレイ中・受け渡し画面：誤操作で消えないよう、2秒以内にもう一度押したらやめる
    if (screen === 'play' || screen === 'pass') {
      if (Date.now() - backAt.current < 2000) { backAt.current = 0; setToast(null); toTitle(); }
      else { backAt.current = Date.now(); showToast('もう一度押すとゲームをやめます'); }
      return;
    }
    // 設定・遊び方：開いた元の画面へ
    if (screen === 'set' || screen === 'help') { closeSub(); return; }
    // 結果画面：タイトルへ
    if (screen === 'res') { SE.tap(); setScreen('title'); return; }
    // タイトル画面：アプリを閉じる
    exitApp();
  };
  // リスナーは1回だけ登録し、最新の状態で動く onBack を呼ぶ
  const onBackRef = useRef(onBack);
  useEffect(() => { onBackRef.current = onBack; });
  useEffect(() => onBackButton(() => onBackRef.current()), []);

  return (
    <main>
      {screen === 'title' && (
        <Title
          names={names}
          onNames={setNames}
          sel={sel}
          own={own}
          prices={prices}
          onPack={pickPack}
          showRestore={NATIVE && IAP_ENABLED}
          onRestore={() => void restore()}
          len={len}
          onLen={(n) => { SE.tap(); setLen(n); }}
          onStart={start}
          onHelp={() => openHelp('title')}
          onSettings={openSettings}
        />
      )}
      {screen === 'pass' && game && (
        <Pass name={game.names[passTo.p]} player={passTo.p} sub={passTo.sub} onGot={() => { SE.tap(); setScreen('play'); }} />
      )}
      {screen === 'play' && game && <Play game={game} onPick={pick} onNext={next} onQuit={toTitle} />}
      {screen === 'res' && game && <Result game={game} onAgain={() => { SE.tap(); setScreen('title'); }} />}
      {screen === 'set' && (
        <Settings
          muted={muted}
          onToggleSound={() => { setMuted(!muted); setMutedState(!muted); SE.tap(); }}
          theme={theme}
          onTheme={(t) => { SE.tap(); setThemeState(t); }}
          version={version}
          onHelp={() => openHelp('set')}
          onBack={closeSub}
        />
      )}
      {screen === 'help' && <Help onBack={closeSub} />}

      <Toast text={toast} />
      {modal?.type === 'msg' && <MessageModal title={modal.title} text={modal.text} onClose={() => setModal(null)} />}
      {modal?.type === 'pack' && (
        <PackModal
          pack={modal.pack}
          price={prices[modal.pack.id] ?? modal.pack.price ?? ''}
          setBusy={(b) => { busy.current = b; }}
          onUnlock={() => unlock(modal.pack)}
          onClose={() => setModal(null)}
          onPending={() => setModal({ type: 'msg', title: modal.pack.name, text: 'お支払いの完了を待っています。完了すると、次にアプリを開いたときに解放されます。' })}
        />
      )}
    </main>
  );
}
