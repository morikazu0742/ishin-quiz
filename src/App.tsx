import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageModal, PackModal, Toast } from './components/Modal';
import type { Pack, Question } from './data/packs';
import { refreshContent, usePacks } from './lib/content';
import { answererOf, other, shuffle, type Game } from './lib/game';
import {
  IAP_ENABLED, NATIVE, adInit, appVersionLabel, exitApp, loadPrices, onBackButton, restorePurchases, syncPurchases,
} from './lib/native';
import { playBgm, setBgm } from './lib/bgm';
import { SE, setSe } from './lib/sound';
import {
  isFirstRun, loadNames, loadPacks, loadSound, loadTheme, saveNames, savePacks, saveOnboarded, saveSound, saveTheme, type Theme,
} from './lib/storage';
import { Album } from './cards/Album';
import { Help } from './screens/Help';
import { Mode } from './screens/Mode';
import { Pass } from './screens/Pass';
import { Play } from './screens/Play';
import { Result } from './screens/Result';
import { Settings } from './screens/Settings';
import { Title } from './screens/Title';
import { DailyModal } from './solo/Daily';
import { firstOpenToday, playedToday } from './solo/daily';
import { finalArrives } from './solo/final';

const Online = lazy(() => import('./online/Online'));
const Solo = lazy(() => import('./solo/Solo'));
// ブラウザで招待リンク（?room=XXXXXX）から開いたら、そのまま参加画面へ
const inviteCode = new URLSearchParams(location.search).get('room') ?? '';
// 初めての人はトップの2択で迷わせず、ひとりで遊ぶの練習1回に直行させる
const firstRun = !inviteCode && isFirstRun();
// 今日の相談者は、その日はじめて開いたときだけトップで勧める。灰島が来る夜は店先の会話を優先する
const dailyAtLaunch = firstOpenToday() && !inviteCode && !firstRun && !playedToday() && !finalArrives();

type Screen = 'mode' | 'online' | 'solo' | 'album' | 'title' | 'play' | 'pass' | 'res' | 'set' | 'help';
type Modal =
  | { type: 'msg'; title: string; text: string }
  | { type: 'pack'; pack: Pack }
  | null;

export function App() {
  const { t } = useTranslation();
  const [screen, setScreen] = useState<Screen>(inviteCode ? 'online' : firstRun ? 'solo' : 'mode');
  const [soloDaily, setSoloDaily] = useState(false);
  const [tutorial, setTutorial] = useState(firstRun);
  const [dailyAsk, setDailyAsk] = useState(dailyAtLaunch);
  const [helpFrom, setHelpFrom] = useState<'mode' | 'set'>('mode');

  const [names, setNames] = useState<[string, string]>(() => loadNames() ?? [t('title.defaultName1'), t('title.defaultName2')]);
  const [len, setLen] = useState(10);
  const packs = usePacks();
  const [sel, setSel] = useState('base');
  const [got, setGot] = useState<Record<string, number>>(loadPacks);
  const [prices, setPrices] = useState<Record<string, string>>({});

  const [sound, setSound] = useState(loadSound);
  const [theme, setThemeState] = useState<Theme>(loadTheme);
  const [version, setVersion] = useState(__APP_VERSION__);

  const [game, setGame] = useState<Game | null>(null);
  const [passTo, setPassTo] = useState<{ p: 0 | 1; sub: string }>({ p: 0, sub: '' });

  const [albumFresh, setAlbumFresh] = useState<string>();
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const busy = useRef(false);

  const own = useCallback(
    (p: Pack) => p.lock === 'free' || (!!got[p.id] && (p.lock !== 'paid' || IAP_ENABLED)),
    [got],
  );
  const updateGot = (next: Record<string, number>) => { setGot(next); savePacks(next); };

  useEffect(() => { void refreshContent(); }, []);
  useEffect(() => { if (firstRun) saveOnboarded(); }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [screen, passTo]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    setSe(sound.se, sound.seVol);
    setBgm(sound.bgm, sound.bgmVol);
    saveSound(sound);
  }, [sound]);
  useEffect(() => {
    // ひとりで遊ぶは画面ごとに曲を変えるので Solo 側に任せる
    if (screen === 'solo') return;
    playBgm(screen === 'mode' || screen === 'title' || screen === 'set' || screen === 'help' || screen === 'album' ? 'top' : null);
  }, [screen]);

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
  const openHelp = (from: 'mode' | 'set') => { SE.tap(); setHelpFrom(from); setScreen('help'); };
  const closeSub = () => { SE.tap(); setScreen(screen === 'help' ? helpFrom : 'mode'); };
  const toMode = () => { SE.tap(); setScreen('mode'); };
  const toTitle = () => { SE.tap(); setGame((g) => g && { ...g, ans: null, guess: null }); setScreen('title'); };

  const pass = (p: 0 | 1, sub: string) => { setPassTo({ p, sub }); setScreen('pass'); SE.pass(); };

  const pickPack = (p: Pack) => {
    SE.tap();
    if (own(p)) setSel(p.id);
    else openPack(p);
  };
  const openPack = (p: Pack) => {
    if (p.lock === 'paid' && !IAP_ENABLED) {
      setModal({ type: 'msg', title: t(`packs.${p.id}.name`), text: t('modal.soon', { desc: t(`packs.${p.id}.desc`) }) });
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
    const before = packs.filter(own).length;
    await restorePurchases();
    const next = await syncPurchases(got);
    busy.current = false;
    if (next) updateGot(next);
    const after = next ? packs.filter((p) => p.lock === 'free' || (!!next[p.id] && (p.lock !== 'paid' || IAP_ENABLED))).length : before;
    setModal({
      type: 'msg',
      title: t('modal.restoreTitle'),
      text: t(!next ? 'modal.restoreFailed' : after - before > 0 ? 'modal.restored' : 'modal.restoreNone'),
    });
  };
  const start = () => {
    const n: [string, string] = [names[0].trim() || t('title.player1'), names[1].trim() || t('title.player2')];
    saveNames(n[0], n[1]);
    const pk = packs.find((p) => p.id === sel) ?? packs[0];
    if (!own(pk)) { openPack(pk); return; }
    const all = t(pk.id, { ns: 'questions', returnObjects: true }) as Question[];
    const qs = shuffle(all).slice(0, Math.min(len, all.length));
    SE.start();
    setGame({ names: n, qs, i: 0, ans: null, guess: null, hits: [0, 0], log: [] });
    pass(0, t('pass.answerTurn'));
  };

  const pick = (k: number) => {
    if (!game) return;
    const { i, ans, qs } = game;
    const p = answererOf(i);
    if (ans === null) {
      SE.tap();
      setGame({ ...game, ans: k });
      pass(other(p), t('pass.guessTurn', { name: game.names[p] }));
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
      pass(answererOf(i), t('pass.answerTurn'));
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
    if (dailyAsk && screen === 'mode') { SE.tap(); setDailyAsk(false); return; }
    // 誤操作でゲームが消えないよう、2秒以内の2回押しでやめる
    if (screen === 'play' || screen === 'pass' || screen === 'online' || screen === 'solo') {
      if (Date.now() - backAt.current < 2000) { backAt.current = 0; setToast(null); if (screen === 'online' || screen === 'solo') toMode(); else toTitle(); }
      else { backAt.current = Date.now(); showToast(t('play.backToast')); }
      return;
    }
    if (screen === 'set' || screen === 'help') { closeSub(); return; }
    if (screen === 'album') { toMode(); return; }
    if (screen === 'res') { SE.tap(); setScreen('title'); return; }
    if (screen === 'title') { toMode(); return; }
    exitApp();
  };
  // ネイティブのリスナーは1回だけ登録し、最新の state を見る onBack を ref 経由で呼ぶ
  const onBackRef = useRef(onBack);
  useEffect(() => { onBackRef.current = onBack; });
  useEffect(() => onBackButton(() => onBackRef.current()), []);

  return (
    <main>
      {screen === 'mode' && (
        <Mode
          onLocal={() => { SE.tap(); setScreen('title'); }}
          onOnline={() => { SE.tap(); setScreen('online'); }}
          onSolo={() => { SE.tap(); setSoloDaily(false); setScreen('solo'); }}
          onAlbum={() => { SE.tap(); setAlbumFresh(undefined); setScreen('album'); }}
          onHelp={() => openHelp('mode')}
          onSettings={openSettings}
        />
      )}
      {screen === 'online' && (
        <Suspense>
          <Online initialCode={inviteCode} packs={packs.filter(own)} onExit={() => setScreen('mode')} />
        </Suspense>
      )}
      {screen === 'solo' && (
        <Suspense>
          <Solo tutorial={tutorial && !soloDaily} daily={soloDaily} onExit={() => { setTutorial(false); setScreen('mode'); }} />
        </Suspense>
      )}
      {screen === 'title' && (
        <Title
          names={names}
          packs={packs}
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
          onBack={toMode}
        />
      )}
      {screen === 'pass' && game && (
        <Pass name={game.names[passTo.p]} player={passTo.p} sub={passTo.sub} onGot={() => { SE.tap(); setScreen('play'); }} />
      )}
      {screen === 'play' && game && <Play game={game} onPick={pick} onNext={next} onQuit={toTitle} />}
      {screen === 'res' && game && (
        <Result
          game={game}
          onAgain={() => { SE.tap(); setScreen('title'); }}
          onAlbum={(fresh) => { setAlbumFresh(fresh); setScreen('album'); }}
        />
      )}
      {screen === 'album' && <Album fresh={albumFresh} onBack={toMode} />}
      {screen === 'set' && (
        <Settings
          sound={sound}
          onSound={setSound}
          theme={theme}
          onTheme={(t) => { SE.tap(); setThemeState(t); }}
          version={version}
          onHelp={() => openHelp('set')}
          onBack={closeSub}
        />
      )}
      {screen === 'help' && <Help onBack={closeSub} />}

      {dailyAsk && screen === 'mode' && (
        <DailyModal
          onPlay={() => { setDailyAsk(false); setSoloDaily(true); setScreen('solo'); }}
          onClose={() => setDailyAsk(false)}
        />
      )}
      <Toast text={toast} />
      {modal?.type === 'msg' && <MessageModal title={modal.title} text={modal.text} onClose={() => setModal(null)} />}
      {modal?.type === 'pack' && (
        <PackModal
          pack={modal.pack}
          price={prices[modal.pack.id] ?? modal.pack.price ?? ''}
          setBusy={(b) => { busy.current = b; }}
          onUnlock={() => unlock(modal.pack)}
          onClose={() => setModal(null)}
          onPending={() => setModal({ type: 'msg', title: t(`packs.${modal.pack.id}.name`), text: t('modal.buyPending') })}
        />
      )}
    </main>
  );
}
