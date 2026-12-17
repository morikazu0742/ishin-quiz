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

  const [names, setNames] = useState<[string, string]>(() => loadNames() ?? ['夫', '妻']);
  const [len, setLen] = useState(10);
  const [sel, setSel] = useState('base');
  const [got, setGot] = useState<Record<string, number>>(loadPacks);
  const [prices, setPrices] = useState<Record<string, string>>({});

  const [muted, setMutedState] = useState(loadMute);
  const [theme, setThemeState] = useState<Theme>(loadTheme);
  const [version, setVersion] = useState(__APP_VERSION__);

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

  useEffect(() => { window.scrollTo(0, 0); }, [screen, passTo]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => { setMuted(muted); saveMute(muted); }, [muted]);

  useEffect(() => {
    if (!NATIVE) return;
    void adInit();
    void appVersionLabel().then((v) => { if (v) setVersion(v); });
    if (IAP_ENABLED) {
      void loadPrices().then(setPrices);
      void syncPurchases(loadPacks()).then((next) => { if (next) updateGot(next); });
    }
  }, []);

  const openSettings = () => { SE.tap(); setScreen('set'); };
  const openHelp = (from: 'title' | 'set') => { SE.tap(); setHelpFrom(from); setScreen('help'); };
  const closeSub = () => { SE.tap(); setScreen(screen === 'help' ? helpFrom : 'title'); };
  const toTitle = () => { SE.tap(); setGame((g) => g && { ...g, ans: null, guess: null }); setScreen('title'); };

  const pass = (p: 0 | 1, sub: string) => { setPassTo({ p, sub }); setScreen('pass'); SE.pass(); };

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

  const pick = (k: number) => {
    if (!game) return;
    const { i, ans, qs } = game;
    const p = answererOf(i);
    if (ans === null) {
      SE.tap();
      setGame({ ...game, ans: k });
      pass(other(p), game.names[p] + 'さんの答えを当てる番です');
      return;
    }
    const g = other(p);
    const ok = k === ans;
    if (ok) SE.ok(); else SE.ng();
    const hits: [number, number] = [...game.hits];
    if (ok) hits[g]++;
    const log = [...game.log, { question: qs[i][0], answer: qs[i][1][ans], guess: qs[i][1][k], ok, answerer: p, guesser: g }];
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

  const toastTimer = useRef(0);
  const backAt = useRef(0);
  const showToast = (t: string) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2000);
  };
  const onBack = () => {
    // 広告の読み込み中・購入処理中に閉じると結果を受け取れないので無視する
    if (modal) { if (!busy.current) { SE.tap(); setModal(null); } return; }
    // 誤操作でゲームが消えないよう、2秒以内の2回押しでやめる
    if (screen === 'play' || screen === 'pass') {
      if (Date.now() - backAt.current < 2000) { backAt.current = 0; setToast(null); toTitle(); }
      else { backAt.current = Date.now(); showToast('もう一度押すとゲームをやめます'); }
      return;
    }
    if (screen === 'set' || screen === 'help') { closeSub(); return; }
    if (screen === 'res') { SE.tap(); setScreen('title'); return; }
    exitApp();
  };
  // ネイティブのリスナーは1回だけ登録し、最新の state を見る onBack を ref 経由で呼ぶ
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
