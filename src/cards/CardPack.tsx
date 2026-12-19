import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { playJingle } from '../lib/jingle';
import { SE } from '../lib/sound';
import { CardBack, CardFace, Tilt } from './CardFace';
import type { Pull } from './cards';
import { ShareButton, type ShareInfo } from './ShareButton';

type Phase = 'pack' | 'torn' | 'ready' | 'charge' | 'flipped';

const TEAR_AT = 0.55;
const TORN_MS = 650;
const OUT_MS = 900;
const CHARGE_MS = 900;
const FLIP_MS = 700;
const SPARKS = 12;

interface Props {
  pull: Pull;
  pct: number;
  share?: ShareInfo;
  /** 2回目以降は開封済みの状態から見せる */
  opened?: boolean;
  onClose: () => void;
  onAlbum?: () => void;
}

export function CardPack({ pull, pct, share, opened, onClose, onAlbum }: Props) {
  const { t } = useTranslation('cards');
  const [phase, setPhase] = useState<Phase>(opened ? 'flipped' : 'pack');
  const [tear, setTear] = useState(0);
  const [shown, setShown] = useState(!!opened);
  const drag = useRef<{ x: number; w: number } | null>(null);
  const { tier } = pull;

  useEffect(() => {
    if (phase === 'torn') {
      const id = setTimeout(() => setPhase('ready'), TORN_MS + OUT_MS);
      return () => clearTimeout(id);
    }
    if (phase === 'charge') {
      playJingle('suspense');
      const id = setTimeout(flip, CHARGE_MS);
      return () => clearTimeout(id);
    }
    if (phase === 'flipped' && !shown) {
      const ids = [setTimeout(() => { SE.don(); setShown(true); playJingle(tier === 4 ? 'fanfareBig' : 'fanfare'); }, FLIP_MS)];
      return () => ids.forEach(clearTimeout);
    }
  }, [phase, tier, shown]);

  const open = () => { if (phase === 'pack') { SE.rip(); setTear(1); setPhase('torn'); } };
  const flip = () => { SE.flip(); setPhase('flipped'); };
  const tapCard = () => {
    if (phase !== 'ready') return;
    if (tier >= 3) setPhase('charge');
    else flip();
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, w: e.currentTarget.getBoundingClientRect().width };
  };
  const move = (e: PointerEvent) => {
    if (!drag.current || phase !== 'pack') return;
    const p = Math.max(0, Math.min(1, Math.abs(e.clientX - drag.current.x) / drag.current.w));
    if (p > tear + 0.08) SE.roll();
    setTear(p);
    if (p >= TEAR_AT) open();
  };
  const up = (e: PointerEvent) => {
    const moved = drag.current && Math.abs(e.clientX - drag.current.x) > 8;
    drag.current = null;
    if (!moved) open();
    else if (phase === 'pack') setTear(0);
  };

  return (
    <div className={`cpack ${phase} t${tier}`} role="dialog" aria-modal="true" aria-label={t('packName')}>
      {shown && !opened && <div className="flash" />}
      {shown && <div className="rays" />}
      <div className="stage">
        {phase !== 'pack' && <div className="burst" />}
        <div className={`card3d${phase === 'flipped' ? ' flipped' : ''}`} onClick={tapCard}>
          <Tilt className={shown ? 'live' : ''}>
            <div className="flipper">
              <div className="face b"><CardBack /></div>
              <div className="face f"><CardFace id={pull.id} /></div>
            </div>
          </Tilt>
          {shown && Array.from({ length: SPARKS }, (_, k) => (
            <i key={k} className="spark" style={{ '--a': `${(360 / SPARKS) * k}deg`, animationDelay: `${(k % 4) * 0.25}s` } as CSSProperties}>✦</i>
          ))}
        </div>
        <div className="pack" style={{ '--tear': tear } as CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
          <div className="pk-top" />
          <div className="pk-flap" />
          <i className="pk-glow" />
          <div className="pk-body">
            <div className="tb-logo"><i /><i /><b>♥</b></div>
            <b>{t('packName')}</b>
            <small>{t('rateLine', { pct })}</small>
          </div>
        </div>
      </div>
      <div className="cp-ui">
        {phase === 'pack' && <p className="tap">{t('tearHint')}</p>}
        {phase === 'ready' && <p className="tap">{t('flipHint')}</p>}
        {shown && (
          <>
            {pull.isNew && <p className="newtag">{t('new')}</p>}
            <div className="cp-btns">
              {share && <ShareButton cardId={pull.id} {...share} />}
              {onAlbum && <button className="go" onClick={() => { SE.tap(); onAlbum(); }}>{t('toAlbum')}</button>}
              <button className="sub2" onClick={() => { SE.tap(); onClose(); }}>{t('close')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
