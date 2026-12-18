import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import { shuffle } from '../lib/game';
import { NATIVE, showAd } from '../lib/native';
import { SE } from '../lib/sound';
import { Avatar, Chibi } from './Avatar';
import { ANSWERS, CHARS, CHAR_COLORS, type CharId, type SoloQuestion } from './chars';

const BEST_KEY = 'ishinSoloBest';
// 広告はアプリだけ（Web は広告なしの方針）。開発中はブラウザでも流れを確かめられるようにする
const ASK_AD = NATIVE || import.meta.env.DEV;

function AdAsk({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { t } = useTranslation('solo');
  const [text, setText] = useState(t('adText'));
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
        <h2 id="adT">{t('adTitle')}</h2>
        <p>{text}</p>
        <button className="go" autoFocus disabled={busy} onClick={() => void play()}>{t('adPlay')}</button>
        {!busy && <button className="sub2" onClick={() => { SE.tap(); onCancel(); }}>{t('adCancel')}</button>}
      </div>
    </div>
  );
}

interface Round {
  q: number;
  char: CharId;
  /** 表示順 → 元の選択肢番号 */
  order: number[];
  pick: number | null;
}

function newRounds(): Round[] {
  // キャラが偏らないよう、4人を順番に混ぜた列から割り当てる
  const chars = [...shuffle(CHARS), ...shuffle(CHARS), ...shuffle(CHARS)];
  return shuffle(ANSWERS.map((_, q) => q)).map((q, k) => ({
    q, char: chars[k], order: shuffle([0, 1, 2, 3]), pick: null,
  }));
}

const loadBest = () => Number(localStorage.getItem(BEST_KEY) ?? 0);

export default function Solo({ onExit }: { onExit: () => void }) {
  const { t } = useTranslation('solo');
  const questions = t('questions', { returnObjects: true }) as SoloQuestion[];
  const name = (c: CharId) => t(`chars.${c}.name`);

  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState(loadBest);
  const [asking, setAsking] = useState(false);
  const played = useRef(0);

  const begin = () => { SE.start(); setAsking(false); setRounds(newRounds()); setI(0); setDone(false); };
  // 1回目は無料。2回目以降は始める前に広告をお願いする
  const start = () => {
    if (ASK_AD && played.current > 0) { SE.tap(); setAsking(true); }
    else begin();
  };
  const adAsk = asking && <AdAsk onDone={begin} onCancel={() => setAsking(false)} />;
  const quit = () => { SE.tap(); setRounds(null); };

  if (!rounds) {
    return (
      <section id="solo">
        <div className="ph">
          <button className="ib" aria-label={t('back')} onClick={() => { SE.tap(); onExit(); }}><BackIcon /></button>
          <h2>{t('title')}</h2>
        </div>
        <div className="card">
          <p className="desc">{t('intro')}</p>
          <ul className="cast">
            {CHARS.map((c) => (
              <li key={c}>
                <Avatar id={c} size={56} />
                <b>{name(c)}</b>
                <small>{t(`chars.${c}.profile`)}</small>
              </li>
            ))}
          </ul>
          <button className="go" onClick={start}>{t('start', { n: ANSWERS.length })}</button>
          {best > 0 && <p className="wait">{t('best', { n: best, total: ANSWERS.length })}</p>}
        </div>
        {adAsk}
      </section>
    );
  }

  const isHit = (r: Round) => r.pick === ANSWERS[r.q][r.char];
  const hits = rounds.filter(isHit).length;

  if (done) {
    const total = rounds.length;
    return (
      <section id="res">
        <p className="lbl">{t('resultLabel')}</p>
        <p className="pct">{t('score', { n: hits, total })}</p>
        <p className="msg">{t(`msg${hits >= 9 ? 9 : hits >= 7 ? 7 : hits >= 4 ? 4 : 0}`)}</p>
        <ul className="rank">
          {CHARS.map((c) => {
            const mine = rounds.filter((r) => r.char === c);
            return (
              <li key={c}>
                <Avatar id={c} size={40} />
                <span>{name(c)}</span>
                <small>{t('perChar', { n: mine.filter(isHit).length, total: mine.length })}</small>
              </li>
            );
          })}
        </ul>
        <ul className="log">
          {rounds.map((r, k) => {
            const qd = questions[r.q];
            return (
              <li key={k}>
                <b>{qd.q}</b>
                {t('log', { name: name(r.char), answer: qd.o[ANSWERS[r.q][r.char]] })}
                <span className={isHit(r) ? 'ok' : 'ng'}>{isHit(r) ? '○' : '×'}</span>
              </li>
            );
          })}
        </ul>
        <button className="go" onClick={start}>{t('again')}</button>
        <button className="sub2" onClick={quit}>{t('toCast')}</button>
        {adAsk}
      </section>
    );
  }

  const r = rounds[i];
  const qd = questions[r.q];
  const answer = ANSWERS[r.q][r.char];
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
    if (hits > best) { localStorage.setItem(BEST_KEY, String(hits)); setBest(hits); }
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
          <Avatar id={r.char} label={name(r.char)} />
          <div>
            <b>{name(r.char)}</b>
            <small>{t(`chars.${r.char}.profile`)}</small>
          </div>
        </div>
        <p className="bubble" style={{ borderColor: CHAR_COLORS[r.char] }} key={`${i}-${answered}`}>
          {answered ? t(`chars.${r.char}.${ok ? 'hit' : 'miss'}`) : qd.hints[r.char]}
        </p>
        <p className="hint">{t('ask', { name: name(r.char) })}</p>
        <h2 className="q">{qd.q}</h2>
        <div className="opts" key={i}>
          {r.order.map((k) => (
            <button
              key={k}
              className={optClass(k)}
              style={answered && k === answer ? { background: CHAR_COLORS[r.char] } : undefined}
              onClick={() => pick(k)}
            >
              {qd.o[k]}
            </button>
          ))}
        </div>
        {answered && (
          <div style={{ marginTop: 16 }}>
            <p className={`verdict ${ok ? 'ok' : 'ng'}`}>{t(ok ? 'hit' : 'miss')}</p>
            <p className="answer">{t('theirAnswer', { name: name(r.char) })}<b>{qd.o[answer]}</b></p>
            <div className="reveal">
              <Chibi id={r.char} label={name(r.char)} />
              <p className="bubble side" style={{ borderColor: CHAR_COLORS[r.char] }}>{qd.reasons[r.char]}</p>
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
