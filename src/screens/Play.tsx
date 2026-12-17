import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { COLORS, answererOf, other, type Game } from '../lib/game';

interface Props {
  game: Game;
  onPick: (k: number) => void;
  onNext: () => void;
  onQuit: () => void;
}

export function Play({ game, onPick, onNext, onQuit }: Props) {
  const { t } = useTranslation();
  const { names, qs, i, ans, guess } = game;
  const n = qs.length;
  const [q, options] = qs[i];
  const p = answererOf(i);
  const g = other(p);
  const guessing = ans !== null;
  const who = guessing ? g : p;
  const done = guess !== null;
  const ok = done && guess === ans;

  const optStyle = (k: number): { className?: string; style?: CSSProperties } => {
    if (!done) return {};
    if (k === ans) return { className: 'pick', style: { background: COLORS[p] } };
    if (k === guess) return { style: { borderColor: COLORS[g], borderStyle: 'dashed' } };
    return { className: 'dim' };
  };

  return (
    <section id="play">
      <div className="bar">
        <span id="qno">{t('play.qno', { n: i + 1, total: n })}</span>
        <div className="dots" id="dots">
          {qs.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}
        </div>
        <button className="quit" id="quit" onClick={onQuit}>{t('play.quit')}</button>
      </div>
      <div className="card">
        <span className="who" id="who" style={{ background: COLORS[who] }}>
          {t(guessing ? 'play.whoGuess' : 'play.whoAnswer', { name: names[who] })}
        </span>
        <h2 className="q" id="q">{q}</h2>
        <p className="hint" id="hint">
          {guessing ? t('play.hintGuess', { name: names[p] }) : t('play.hintAnswer', { other: names[g] })}
        </p>
        {/* key で作り直し、押した直後のフォーカスや見た目を次の問題に持ち越さない */}
        <div className="opts" id="opts" key={`${i}-${guessing}`}>
          {options.map((t, k) => (
            <button key={k} {...optStyle(k)} onClick={() => { if (!done) onPick(k); }}>{t}</button>
          ))}
        </div>
        {done && ans !== null && guess !== null && (
          <div id="after" style={{ marginTop: 16 }}>
            <p style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px', color: ok ? COLORS[0] : COLORS[1] }}>
              {t(ok ? 'play.hit' : 'play.miss')}
            </p>
            <p className="hint">
              {t('play.theirAnswer', { name: names[p] })}<b>{options[ans]}</b>
              {!ok && <><br />{t('play.theirGuess', { name: names[g], guess: options[guess] })}</>}
            </p>
            <button className="go" id="nx" onClick={onNext}>{t(i + 1 < n ? 'play.next' : 'play.seeResult')}</button>
          </div>
        )}
      </div>
    </section>
  );
}
