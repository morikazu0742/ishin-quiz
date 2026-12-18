import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CardReward } from '../cards/CardReward';
import { COLORS, resultMessage, type Game } from '../lib/game';

interface Props {
  game: Game;
  onAgain: () => void;
  onAlbum: (fresh?: string) => void;
}

export function Result({ game, onAgain, onAlbum }: Props) {
  const { t } = useTranslation();
  const { names, hits, log, qs } = game;
  const n = qs.length;
  const pct = Math.round(((hits[0] + hits[1]) / n) * 100);
  const per = n / 2;

  const [shown, setShown] = useState(0);
  useEffect(() => {
    let c = 0;
    setShown(0);
    const t = setInterval(() => {
      c = Math.min(pct, c + 3);
      setShown(c);
      if (c >= pct) clearInterval(t);
    }, 25);
    return () => clearInterval(t);
  }, [pct]);

  return (
    <section id="res">
      <p className="lbl">{t('result.label')}</p>
      <p className="pct" id="pct">{`${shown}%`}</p>
      <p className="msg" id="msg">{t(resultMessage(pct))}</p>
      <div className="sc" id="sc">
        {([0, 1] as const).map((p) => (
          <div key={p} style={{ background: COLORS[p] }}>
            <small>{t('result.hits', { name: names[p] })}</small>
            <b>{`${hits[p]} / ${per}`}</b>
          </div>
        ))}
      </div>
      <CardReward pct={pct} who={`${names[0]} & ${names[1]}`} message={t(resultMessage(pct))} onAlbum={onAlbum} />
      <ul className="log" id="log">
        {log.map((l, k) => (
          <li key={k}>
            <b>{l.question}</b>
            {t('result.log', { answerer: names[l.answerer], answer: l.answer, guesser: names[l.guesser], guess: l.guess })}<span className={l.ok ? 'ok' : 'ng'}>{l.ok ? '○' : '×'}</span>
          </li>
        ))}
      </ul>
      <button className="go" id="again" onClick={onAgain}>{t('result.again')}</button>
    </section>
  );
}
