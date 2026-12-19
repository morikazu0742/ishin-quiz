import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import coffee from '../assets/yomi-coffee.png';
import door from '../assets/yomi-door.png';
import duel from '../assets/yomi-duel.png';
import lanternOn from '../assets/prop-lantern-0.png';
import lettersPile from '../assets/prop-letters-0.png';
import letterOne from '../assets/prop-letters-1.png';
import signboard from '../assets/prop-sign.png';
import shop from '../assets/shop.png';
import walk from '../assets/walk.png';
import yomiWalk from '../assets/yomi-walk.png';
import { Chibi } from '../solo/Avatar';
import { SE } from '../lib/sound';
import { CHAR_COLORS, CHARS, FINAL, type CharId } from '../solo/chars';
import { dailyChar, playedToday } from '../solo/daily';
import { finalArrives, meetFinal } from '../solo/final';

/** ヨミが店から出てきて缶コーヒー片手に空を見上げ、今日の相談者がいればやってくる。1セッション1回だけ通しで流す */
const STEPS = [
  { at: 0, frame: 0 }, // 扉から出て歩いてくる（yomi-walk.png）
  { at: 1300, frame: 1 }, // 夜空を見上げる
  { at: 3600, frame: 2 }, // 飲む
  { at: 4500, frame: 3 }, // ひと息
  { at: 5600, frame: 4 }, // 相談者に気づいて振り向く
];
/** 相談者が来ない日は、ひと息ついたところから暇つぶしの待機に入る */
const IDLE_STEPS = STEPS.slice(0, -1);
const SEEN = 'ishinOpeningSeen';
/** yomi-door.png のコマ */
const DRINK = 0;
const HOLD = 1;
const COME = 2;
/** 店に入るときの流れ（ms）: 扉を開ける → 笑って招く → 暗転して店内へ */
const ENTER_SAY = 250;
const ENTER_FADE = 1500;
const ENTER_DONE = 1900;

const sheet = (src: string, frame: number, frames: number) =>
  ({ '--sheet': `url(${src})`, '--x': `${(frame * 100) / (frames - 1)}%`, '--n': frames }) as CSSProperties;

/** walk.png は6列。ユーザーが1キャラずつ描き直した歩きはコマ数がまちまちなので、使う列数をキャラごとに持つ */
/** 読んだお知らせの文面。文面が変わると道に手紙が散らばる（読むと1通だけ残る） */
const NEWS_READ = 'ishinNewsRead';

const WALK_COLS = 6;
const WALK_FRAMES: Partial<Record<CharId, number>> = { oji: 5, eng: 5 };

const walking = (src: string, frames: number, cycle: number, cols = frames, row = 0, rows = 1) =>
  ({ '--sheet': `url(${src})`, '--n': frames, '--cols': cols, '--cycle': `${cycle}s`, '--y': `${rows > 1 ? (row * 100) / (rows - 1) : 0}%`, '--rows': rows }) as CSSProperties;

/** 灰島の夜は店先の会話を優先し、それ以外は今日の相談者が来ていれば話を聞ける。扉（相談者がいない夜は店先のどこでも）で店に入る */
export function Shop({ onEntered, onDaily, onFinal, onHelp, onSettings, onNews }: {
  onEntered: () => void;
  onHelp: () => void;
  onSettings: () => void;
  onNews: () => void;
  onDaily: () => void;
  onFinal: () => void;
}) {
  const { t } = useTranslation();
  const { t: ts } = useTranslation('solo');
  const [final] = useState(finalArrives);
  const [guest] = useState(() => (final ? FINAL : playedToday() ? null : dailyChar()));
  const steps = guest ? STEPS : IDLE_STEPS;
  const [step, setStep] = useState(() =>
    !final && (sessionStorage.getItem(SEEN) || matchMedia('(prefers-reduced-motion: reduce)').matches) ? steps.length - 1 : -1,
  );
  const [line, setLine] = useState(0);
  const [idle, setIdle] = useState(HOLD);
  const [entering, setEntering] = useState(false);
  const [enter, setEnter] = useState(0);
  const lines = final ? (ts('final.arrive', { returnObjects: true }) as [string, string][]) : [];
  const done = step === steps.length - 1;
  const [arrived, setArrived] = useState(done);
  const waiting = done && !guest && !entering;

  const goIn = () => {
    SE.tap();
    setEntering(true);
  };

  const tap = () => {
    if (entering) return;
    if (!done) { setStep(steps.length - 1); setArrived(true); return; }
    if (!guest) { goIn(); return; }
    SE.tap();
    if (!final) { onDaily(); return; }
    if (line + 1 < lines.length) { setLine(line + 1); return; }
    meetFinal();
    localStorage.setItem('ishinSoloChar', FINAL);
    onFinal();
  };

  useEffect(() => {
    if (done) return;
    sessionStorage.setItem(SEEN, '1');
    const timers = steps.map((s, k) => setTimeout(() => setStep(k), s.at + 50));
    return () => timers.forEach(clearTimeout);
  }, [done, steps]);

  // 誰も来ない夜は、缶コーヒーをときどき口に運びながら待つ
  useEffect(() => {
    if (!waiting) return;
    const id = setTimeout(() => setIdle(idle === HOLD ? DRINK : HOLD), idle === HOLD ? 3600 : 1300);
    return () => clearTimeout(id);
  }, [waiting, idle]);

  useEffect(() => {
    if (!entering) return;
    SE.flip();
    const ids = [
      setTimeout(() => setEnter(1), ENTER_SAY),
      setTimeout(() => setEnter(2), ENTER_FADE),
      setTimeout(onEntered, ENTER_DONE),
    ];
    return () => ids.forEach(clearTimeout);
  }, [entering, onEntered]);

  const newsKey = (t('news.items', { returnObjects: true }) as string[]).join('\n');
  const [newsRead, setNewsRead] = useState(() => localStorage.getItem(NEWS_READ) === newsKey);
  const readNews = () => {
    localStorage.setItem(NEWS_READ, newsKey);
    setNewsRead(true);
    onNews();
  };
  const props = [
    { id: 'sign', src: signboard, label: t('title.help'), go: onHelp },
    { id: 'lantern', src: lanternOn, label: t('title.settings'), go: onSettings },
    { id: 'letters', src: newsRead ? letterOne : lettersPile, label: t('news.title'), go: readNews },
  ];
  const useProp = (go: () => void) => {
    SE.tap();
    go();
  };

  const sign = t('mode.sign');
  // 縦書きの看板に収まる大きさ。かな・漢字は1文字、英数字は約半分で数える
  const ems = [...sign].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 1 : 0.62), 0);
  const frame = steps[Math.max(step, 0)].frame;
  const facing = final && done && line > 0;
  const [who, said] = lines[line] ?? [];
  const guestColor = guest ? { borderColor: CHAR_COLORS[guest] } : undefined;
  return (
    <div
      className={`shop${final ? ' final' : ''}${entering ? ' entering' : ''}${enter === 2 ? ' fade' : ''}`}
      role="img"
      aria-label={t('mode.shopAlt')}
      onClick={tap}
    >
      <img src={shop} alt="" />
      <b className="sign" style={{ '--fs': `min(4.2cqw, ${(9 / ems).toFixed(2)}cqw)` } as CSSProperties}>{sign}</b>
      {!entering && props.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`prop ${p.id}`}
          aria-label={p.label}
          onClick={(e) => { e.stopPropagation(); useProp(p.go); }}
        >
          <img src={p.src} alt="" />
        </button>
      ))}
      {entering ? (
        <>
          <div className="fig door"><span className="sprite" style={sheet(door, COME, 4)} /></div>
          {enter > 0 && <p className="say come">{t('mode.come')}</p>}
        </>
      ) : (
        <>
          {waiting ? (
            <div className="fig wait"><span className="sprite" style={sheet(door, idle, 4)} /></div>
          ) : (
            <div className={`fig y${step <= 0 ? ' walking' : ''}`}>
              {step <= 0
                ? <span className="walk" style={walking(yomiWalk, 6, 0.72)} />
                : <span className="sprite" style={facing ? sheet(duel, 0, 5) : sheet(coffee, frame, 5)} />}
            </div>
          )}
          {guest && step >= 3 && (
            <div
              className={`fig g${arrived ? '' : ' walking'}`}
              onAnimationEnd={(e) => { if (e.target === e.currentTarget) setArrived(true); }}
            >
              {arrived
                ? <Chibi id={guest} mood={final ? 'idle' : 'wave'} />
                : <span className="walk" style={walking(walk, WALK_FRAMES[guest] ?? 4, 0.14 * (WALK_FRAMES[guest] ?? 4), WALK_COLS, CHARS.indexOf(guest), CHARS.length)} />}
            </div>
          )}
          {(step === 1 || step === 2) && <p className="say sky">{t('mode.sky')}</p>}
          {done && !final && (
            <button type="button" className="doorspot" onClick={(e) => { e.stopPropagation(); goIn(); }}>
              <small>{t('mode.enterShop')}</small>
            </button>
          )}
          {waiting && <p className="say yomi">{t('mode.next')}</p>}
          {waiting && <p className="say enter">☝ {t('mode.tapEnter')}</p>}
          {done && guest && !final && (
            <>
              <p className="say yomi">{t('mode.yomi')}</p>
              <p className="say guest" style={guestColor}>{ts(`chars.${guest}.ready`)}</p>
              <p className="say enter">☝ {t('mode.listen')}</p>
            </>
          )}
          {done && final && (
            <p key={line} className={`say ${who === 'yomi' ? 'yomi' : 'guest'}`} style={who === 'yomi' ? undefined : guestColor}>{said}</p>
          )}
          {done && final && line === lines.length - 1 && <p className="say enter">☝ {ts('final.enter')}</p>}
        </>
      )}
    </div>
  );
}
