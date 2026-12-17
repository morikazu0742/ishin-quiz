import { useEffect, useState } from 'react';
import { COLORS, resultMessage, type Game } from '../lib/game';

interface Props {
  game: Game;
  onAgain: () => void;
}

export function Result({ game, onAgain }: Props) {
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
      <p className="lbl">ふたりの以心伝心度</p>
      <p className="pct" id="pct">{`${shown}%`}</p>
      <p className="msg" id="msg">{resultMessage(pct)}</p>
      <div className="sc" id="sc">
        {([0, 1] as const).map((p) => (
          <div key={p} style={{ background: COLORS[p] }}>
            <small>{`${names[p]}さんの的中`}</small>
            <b>{`${hits[p]} / ${per}`}</b>
          </div>
        ))}
      </div>
      <ul className="log" id="log">
        {log.map((l, k) => (
          <li key={k}>
            <b>{l.question}</b>
            {`${names[l.answerer]}：${l.answer} ／ ${names[l.guesser]}の予想：${l.guess} `}<span className={l.ok ? 'ok' : 'ng'}>{l.ok ? '○' : '×'}</span>
          </li>
        ))}
      </ul>
      <button className="go" id="again" onClick={onAgain}>もう一回</button>
    </section>
  );
}
