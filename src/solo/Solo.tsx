import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import { shuffle } from '../lib/game';
import { NATIVE, showAd } from '../lib/native';
import { SE } from '../lib/sound';
import { Avatar, Chibi } from './Avatar';
import { ANSWERS, CHARS, CHAR_COLORS, HARD, LOCKED, type CharId, type SoloQuestion } from './chars';

const BEST_KEY = 'ishinSoloBestByChar';
const CHAR_KEY = 'ishinSoloChar';
const READY_MS = 2600;
// 広告はアプリだけ（Web は広告なしの方針）。開発中はブラウザでも流れを確かめられるようにする
const ASK_AD = NATIVE || import.meta.env.DEV;

function AdAsk({ lockedChar, onDone, onCancel }: { lockedChar?: CharId; onDone: () => void; onCancel: () => void }) {
  const { t } = useTranslation('solo');
  const name = lockedChar && t(`chars.${lockedChar}.name`);
  const [text, setText] = useState(name ? t('adTextLock', { name }) : t('adText'));
  const [busy, setBusy] = useState(false);

  const play = async () => {
    SE.tap();
    setBusy(true);
    setText(t('adLoading'));
    try {
      if (NATIVE) await showAd();
      else await new Promise((r) => setTimeout(r, 1500));
    } catch (e) {
      // 読み込めないとき（在庫なし・オフライン）は遊べなくしない。途中で閉じたときだけ止める
      if ((e as Error)?.message === 'dismissed') {
        setText(t('adDismissed'));
        setBusy(false);
        return;
      }
      console.warn('ad', e);
    }
    onDone();
  };

  return (
    <div id="modal" role="dialog" aria-modal="true" aria-labelledby="adT">
      <div className="card">
        <h2 id="adT">{name ? t('adTitleLock', { name }) : t('adTitle')}</h2>
        <p>{text}</p>
        <button className="go" autoFocus disabled={busy} onClick={() => void play()}>{t('adPlay')}</button>
        {!busy && <button className="sub2" onClick={() => { SE.tap(); onCancel(); }}>{t('adCancel')}</button>}
      </div>
    </div>
  );
}

function Ready({ char, onGo }: { char: CharId; onGo: () => void }) {
  const { t } = useTranslation('solo');
  useEffect(() => {
    const id = setTimeout(onGo, READY_MS);
    return () => clearTimeout(id);
  }, [onGo]);
  return (
    <section id="solo" className="ready" onClick={() => { SE.tap(); onGo(); }}>
      <p className="lbl">{t('start', { name: t(`chars.${char}.name`), n: ANSWERS.length })}</p>
      <h2>{t('title')}</h2>
      <p className="bubble" style={{ borderColor: CHAR_COLORS[char] }}>{t(`chars.${char}.ready`)}</p>
      <Chibi id={char} label={t(`chars.${char}.name`)} mood="wave" />
      <small>{t('tapToStart')}</small>
    </section>
  );
}

interface Round {
  q: number;
  /** 表示順 → 元の選択肢番号 */
  order: number[];
  pick: number | null;
}

const newRounds = (): Round[] =>
  shuffle(ANSWERS.map((_, q) => q)).map((q) => ({ q, order: shuffle([0, 1, 2, 3]), pick: null }));

type Best = Partial<Record<CharId, number>>;
const loadBest = (): Best => {
  try { return JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}') as Best; } catch { return {}; }
};
const loadChar = (): CharId | null => {
  const c = localStorage.getItem(CHAR_KEY);
  return CHARS.find((x) => x === c) ?? null;
};

export default function Solo({ onExit }: { onExit: () => void }) {
  const { t } = useTranslation('solo');
  const questions = t('questions', { returnObjects: true }) as SoloQuestion[];
  const name = (c: CharId) => t(`chars.${c}.name`);

  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState(loadBest);
  const [char, setChar] = useState(loadChar);
  const [asking, setAsking] = useState(false);
  const [ready, setReady] = useState(false);
  const played = useRef(0);

  const choose = (c: CharId) => { SE.tap(); setChar(c); localStorage.setItem(CHAR_KEY, c); };
  const begin = () => { SE.start(); setAsking(false); setRounds(newRounds()); setI(0); setDone(false); setReady(true); };
  const go = useCallback(() => setReady(false), []);
  const locked = char !== null && LOCKED.includes(char);
  // 1回目は無料。2回目以降と広告キャラは始める前に広告をお願いする
  const start = () => {
    if (ASK_AD && (played.current > 0 || locked)) { SE.tap(); setAsking(true); }
    else begin();
  };
  const adAsk = asking && <AdAsk lockedChar={locked ? char : undefined} onDone={begin} onCancel={() => setAsking(false)} />;
  const quit = () => { SE.tap(); setRounds(null); };

  if (!rounds || !char) {
    const charBest = char ? best[char] ?? 0 : 0;
    return (
      <section id="solo">
        <div className="ph">
          <button className="ib" aria-label={t('back')} onClick={() => { SE.tap(); onExit(); }}><BackIcon /></button>
          <h2>{t('title')}</h2>
        </div>
        <div className="card">
          <p className="desc">{t('intro')}</p>
          <div className="cast" role="radiogroup" aria-label={t('pick')}>
            {CHARS.map((c) => (
              <button
                key={c}
                role="radio"
                aria-checked={c === char}
                style={c === char ? { borderColor: CHAR_COLORS[c] } : undefined}
                onClick={() => choose(c)}
              >
                <Avatar id={c} size={56} />
                <b>{name(c)}</b>
                <small>{t(`chars.${c}.profile`)}</small>
                {(HARD.includes(c) || (ASK_AD && LOCKED.includes(c))) && (
                  <span className="tags">
                    {HARD.includes(c) && <i className="tag hard">{t('hard')}</i>}
                    {ASK_AD && LOCKED.includes(c) && <i className="tag ad">{t('locked')}</i>}
                  </span>
                )}
              </button>
            ))}
          </div>
          <button className="go" disabled={!char} onClick={start}>
            {char ? t('start', { name: name(char), n: ANSWERS.length }) : t('pick')}
          </button>
          {charBest > 0 && <p className="wait">{t('best', { n: charBest, total: ANSWERS.length })}</p>}
        </div>
        {adAsk}
      </section>
    );
  }

  if (ready) return <Ready char={char} onGo={go} />;

  const isHit = (r: Round) => r.pick === ANSWERS[r.q][char];
  const hits = rounds.filter(isHit).length;

  if (done) {
    const total = rounds.length;
    return (
      <section id="res">
        <p className="lbl">{t('resultLabel')}</p>
        <p className="pct">{t('score', { n: hits, total })}</p>
        <p className="msg">{t(`msg${hits >= 9 ? 9 : hits >= 7 ? 7 : hits >= 4 ? 4 : 0}`, { name: name(char) })}</p>
        <div className="reveal">
          <Chibi id={char} label={name(char)} mood={hits >= 7 ? 'hit' : 'idle'} />
          <p className="bubble side" style={{ borderColor: CHAR_COLORS[char] }}>{t(`chars.${char}.${hits >= 7 ? 'hit' : 'miss'}`)}</p>
        </div>
        <ul className="log">
          {rounds.map((r, k) => {
            const qd = questions[r.q];
            return (
              <li key={k}>
                <b>{qd.q}</b>
                {t('log', { name: name(char), answer: qd.o[ANSWERS[r.q][char]] })}
                <span className={isHit(r) ? 'ok' : 'ng'}>{isHit(r) ? '○' : '×'}</span>
              </li>
            );
          })}
        </ul>
        <button className="go" onClick={quit}>{t('again')}</button>
      </section>
    );
  }

  const r = rounds[i];
  const qd = questions[r.q];
  const answer = ANSWERS[r.q][char];
  const answered = r.pick !== null;
  const ok = isHit(r);

  const pick = (k: number) => {
    if (answered) return;
    if (k === answer) SE.ok(); else SE.ng();
    setRounds(rounds.map((x, n) => (n === i ? { ...x, pick: k } : x)));
  };
  const next = () => {
    SE.tap();
    if (i + 1 < rounds.length) { setI(i + 1); return; }
    setDone(true);
    played.current++;
    SE.fan((hits / rounds.length) * 100);
    if (hits > (best[char] ?? 0)) {
      const b = { ...best, [char]: hits };
      localStorage.setItem(BEST_KEY, JSON.stringify(b));
      setBest(b);
    }
  };

  const optClass = (k: number) => {
    if (!answered) return undefined;
    if (k === answer) return 'pick';
    return k === r.pick ? 'mine' : 'dim';
  };

  return (
    <section id="solo">
      <div className="bar">
        <span>{t('qno', { n: i + 1, total: rounds.length })}</span>
        <div className="dots">{rounds.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
        <button className="quit" onClick={quit}>{t('quit')}</button>
      </div>
      <div className="card">
        <div className="speaker">
          <Avatar id={char} label={name(char)} />
          <div>
            <b>{name(char)}</b>
            <small>{t(`chars.${char}.profile`)}</small>
          </div>
        </div>
        <p className="bubble" style={{ borderColor: CHAR_COLORS[char] }} key={`${i}-${answered}`}>
          {answered ? t(`chars.${char}.${ok ? 'hit' : 'miss'}`) : qd.hints[char]}
        </p>
        <p className="hint">{t('ask', { name: name(char) })}</p>
        <h2 className="q">{qd.q}</h2>
        <div className="opts" key={i}>
          {r.order.map((k) => (
            <button
              key={k}
              className={optClass(k)}
              style={answered && k === answer ? { background: CHAR_COLORS[char] } : undefined}
              onClick={() => pick(k)}
            >
              {qd.o[k]}
            </button>
          ))}
        </div>
        {answered && (
          <div style={{ marginTop: 16 }}>
            <p className={`verdict ${ok ? 'ok' : 'ng'}`}>{t(ok ? 'hit' : 'miss')}</p>
            <p className="answer">{t('theirAnswer', { name: name(char) })}<b>{qd.o[answer]}</b></p>
            <div className="reveal">
              <Chibi id={char} label={name(char)} mood={ok ? 'hit' : 'miss'} />
              <p className="bubble side" style={{ borderColor: CHAR_COLORS[char] }}>{qd.reasons[char]}</p>
            </div>
            <button className="go" onClick={next} ref={(el) => el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}>
              {t(i + 1 < rounds.length ? 'next' : 'seeResult')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
