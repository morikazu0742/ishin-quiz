import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { COLORS } from '../lib/game';

interface Props {
  name: string;
  player: 0 | 1;
  sub: string;
  onGot: () => void;
}

export function Pass({ name, player, sub, onGot }: Props) {
  const { t } = useTranslation();
  return (
    <section id="pass">
      <div className="phone" id="phone" style={{ '--pc': COLORS[player] } as CSSProperties} />
      <h2 id="passT">{t('pass.title', { name })}</h2>
      <p id="passS">{sub}</p>
      <button className="go" id="got" onClick={onGot}>{t('pass.got')}</button>
    </section>
  );
}
