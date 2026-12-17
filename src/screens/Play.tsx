import type { CSSProperties } from 'react';
import { COLORS, answererOf, other, type Game } from '../lib/game';

interface Props {
  game: Game;
  onPick: (k: number) => void;
  onNext: () => void;
  onQuit: () => void;
}

export function Play({ game, onPick, onNext, onQuit }: Props) {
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
        <span id="qno">{`Q${i + 1} / ${n}`}</span>
        <div className="dots" id="dots">
          {qs.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}
        </div>
        <button className="quit" id="quit" onClick={onQuit}>やめる</button>
      </div>
      <div className="card">
        <span className="who" id="who" style={{ background: COLORS[who] }}>
          {`${names[who]}さん${guessing ? 'が予想' : 'の番'}`}
        </span>
        <h2 className="q" id="q">{q}</h2>
        <p className="hint" id="hint">
          {guessing ? `${names[p]}さんはどれを選んだ？` : `自分の答えをこっそり選んでね。${names[g]}さんは見ないで！`}
        </p>
        {/* 問題が変わったら選択肢のボタンを作り直す（押した直後の見た目が次の問題に残らないように） */}
        <div className="opts" id="opts" key={`${i}-${guessing}`}>
          {options.map((t, k) => (
            <button key={k} {...optStyle(k)} onClick={() => { if (!done) onPick(k); }}>{t}</button>
          ))}
        </div>
        {done && ans !== null && guess !== null && (
          <div id="after" style={{ marginTop: 16 }}>
            <p style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px', color: ok ? COLORS[0] : COLORS[1] }}>
              {ok ? 'ぴったり！' : 'ざんねん…'}
            </p>
            <p className="hint">
              {`${names[p]}さんの答え：`}<b>{options[ans]}</b>
              {!ok && <><br />{`${names[g]}さんの予想：${options[guess]}`}</>}
            </p>
            <button className="go" id="nx" onClick={onNext}>{i + 1 < n ? '次の問題へ' : '結果を見る'}</button>
          </div>
        )}
      </div>
    </section>
  );
}
