import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { playBgm } from '../lib/bgm';
import { SE } from '../lib/sound';
import { Pixel } from './Pixel';
import { CHEST_CLOSED, CHEST_OPEN, ITEM_SPRITES } from './sprites';
import type { Treasure } from './treasure';

const STAR_START_MS = 700;
const STAR_STEP_MS = 260;
const SPARKS = 10;

export interface Prize {
  treasure: Treasure;
  isNew: boolean;
  shards: number;
  perfect: boolean;
}

export function Chest({ prize, onClose, onZukan }: { prize: Prize; onClose: () => void; onZukan: () => void }) {
  const { t } = useTranslation('solo');
  const [open, setOpen] = useState(false);
  const { treasure, isNew, shards, perfect } = prize;
  const r = treasure.rarity;

  useEffect(() => {
    if (!open) return;
    SE.don();
    const ids = Array.from({ length: r }, (_, k) => setTimeout(SE.tick, STAR_START_MS + k * STAR_STEP_MS));
    ids.push(setTimeout(() => playBgm(r === 3 ? 'fanfareBig' : 'fanfare'), STAR_START_MS + r * STAR_STEP_MS));
    return () => ids.forEach(clearTimeout);
  }, [open, r]);

  const tapOpen = () => { if (!open) setOpen(true); };

  return (
    <div className={`chest r${r} ${open ? 'open' : 'shut'}`} role="dialog" aria-modal="true" aria-label={t('chestBtn')} onClick={tapOpen}>
      {open && <div className="flash" />}
      {perfect && <p className="perfect">{t('chestPerfect')}</p>}
      <div className="stage">
        {open && <div className="rays" />}
        {open && (
          <div className="prize">
            <Pixel sprite={ITEM_SPRITES[treasure.id]} size={128} box={16} label={t(`items.${treasure.id}`)} />
            {Array.from({ length: SPARKS }, (_, k) => (
              <i key={k} className="spark" style={{ '--a': `${(360 / SPARKS) * k}deg`, animationDelay: `${0.4 + (k % 5) * 0.18}s` } as CSSProperties}>✦</i>
            ))}
          </div>
        )}
        <Pixel sprite={open ? CHEST_OPEN : CHEST_CLOSED} size={144} className="box" />
      </div>
      {open ? (
        <div className="info">
          <p className="stars">
            {Array.from({ length: r }, (_, k) => <span key={k} style={{ animationDelay: `${(STAR_START_MS + k * STAR_STEP_MS) / 1000}s` }}>★</span>)}
          </p>
          <h3>{t(`items.${treasure.id}`)}</h3>
          <p className={isNew ? 'new' : 'dup'}>{isNew ? t('new') : t('dup', { n: shards })}</p>
          <button className="go" onClick={() => { SE.tap(); onZukan(); }}>{t('toZukan')}</button>
          <button className="sub2" onClick={() => { SE.tap(); onClose(); }}>{t('close')}</button>
        </div>
      ) : (
        <p className="tap">{t('chestTap')}</p>
      )}
    </div>
  );
}
