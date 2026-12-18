import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SE } from '../lib/sound';
import { BOOST_MAX, BOOSTS, giftReady, untilTomorrow, type Bag as BagState, type Boost } from './bag';
import { HOURGLASS, STAR_UP } from './bagSprites';
import { Pixel } from './Pixel';
import { CHEST_CLOSED } from './sprites';

export const ICONS = { time: HOURGLASS, score: STAR_UP } as const;
const HOUR = 3600_000;

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const Pips = ({ n }: { n: number }) => (
  <span className="pips" aria-hidden="true">{Array.from({ length: BOOST_MAX }, (_, k) => <i key={k} className={k < n ? 'on' : ''} />)}</span>
);

export function Bag({ bag, armed, busy, giftLeft, onArm, onRefill, onGift }: {
  bag: BagState;
  armed: Record<Boost, boolean>;
  busy: boolean;
  /** まだ毎日のお宝でもらえるものが残っているか */
  giftLeft: boolean;
  onArm: (b: Boost) => void;
  onRefill: (b: Boost) => void;
  onGift: () => void;
}) {
  const { t } = useTranslation('solo');
  const now = useNow();
  const ready = giftReady(bag, now);

  return (
    <div className="bag">
      <p className="lab">{t('bag.title')}</p>
      <div className="slot">
        <Pixel sprite={CHEST_CLOSED} size={34} />
        <div>
          <b>{t('bag.gift')}</b>
          <small>{t('bag.giftDesc')}</small>
        </div>
        {!giftLeft ? (
          <small className="state">{t('bag.giftAll')}</small>
        ) : ready ? (
          <button className="get" disabled={busy} onClick={() => { SE.tap(); onGift(); }}>{t('bag.watch')}</button>
        ) : (
          <small className="state">{t('bag.giftWait', { n: Math.max(1, Math.ceil(untilTomorrow(now) / HOUR)) })}</small>
        )}
      </div>
      {BOOSTS.map((b) => (
        <div key={b} className={`slot${armed[b] ? ' armed' : ''}`}>
          <Pixel sprite={ICONS[b]} size={30} />
          <div>
            <b>{t(`bag.${b}`)}</b>
            <small>{t(`bag.${b}Desc`)}</small>
            <Pips n={bag[b]} />
          </div>
          <span className="acts">
            {bag[b] > 0 && (
              <button className="use" aria-pressed={armed[b]} onClick={() => { SE.tap(); onArm(b); }}>
                {t(armed[b] ? 'bag.using' : 'bag.use')}
              </button>
            )}
            {bag[b] < BOOST_MAX && (
              <button className="get" disabled={busy} onClick={() => { SE.tap(); onRefill(b); }}>{t('bag.refill')}</button>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}
