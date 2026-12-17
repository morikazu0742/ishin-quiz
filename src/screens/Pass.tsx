import type { CSSProperties } from 'react';
import { COLORS } from '../lib/game';

interface Props {
  name: string;
  player: 0 | 1;
  sub: string;
  onGot: () => void;
}

export function Pass({ name, player, sub, onGot }: Props) {
  return (
    <section id="pass">
      <div className="phone" id="phone" style={{ '--pc': COLORS[player] } as CSSProperties} />
      <h2 id="passT">{`${name}さんにスマホを渡してね`}</h2>
      <p id="passS">{sub}</p>
      <button className="go" id="got" onClick={onGot}>受け取った！</button>
    </section>
  );
}
