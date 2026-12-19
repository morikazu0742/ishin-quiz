import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { playBgm } from '../lib/bgm';
import { SE } from '../lib/sound';
import room from '../assets/room.png';
import { Chibi } from './Avatar';
import { Pixel } from './Pixel';
import { Gift } from './Gift';
import { ITEM_SPRITES } from './sprites';
import type { Treasure } from './treasure';

const OPENING_MS = 1100;
const REVEAL_MS = 900;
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
  const [phase, setPhase] = useState<'shut' | 'opening' | 'open'>('shut');
  const open = phase === 'open';
  const { treasure, isNew, shards, perfect } = prize;
  const r = treasure.rarity;

  useEffect(() => {
    if (phase === 'opening') {
      playBgm('suspense');
      const id = setTimeout(() => setPhase('open'), OPENING_MS);
      return () => clearTimeout(id);
    }
    if (phase !== 'open') return;
    SE.don();
    const ids = [setTimeout(() => playBgm(r === 3 ? 'fanfareBig' : 'fanfare'), REVEAL_MS)];
    for (let k = 0; k < r; k++) ids.push(setTimeout(SE.tick, REVEAL_MS + 300 + k * STAR_STEP_MS));
    return () => ids.forEach(clearTimeout);
  }, [phase, r]);

  const tapOpen = () => { if (phase === 'shut') setPhase('opening'); };

  // 相談者が包みを置いていく → タップでヨミが受け取って頭上に掲げる（タメ）→ 包みがほどけて中身が出る
  return (
    <div className={`chest r${r} ${phase}`} role="dialog" aria-modal="true" aria-label={t('chestBtn')} onClick={tapOpen}>
      <img className="room" src={room} alt="" />
      {open && <div className="flash" />}
      {perfect && <p className="perfect">{t('chestPerfect')}</p>}
      <div className="stage">
        {open && <div className="rays" />}
        {phase === 'shut' ? (
          <>
            <div className="guest"><Chibi id={treasure.char} mood="wave" /></div>
            <Gift char={treasure.char} scale={1.6} className="box" />
          </>
        ) : (
          <div className="hero-get">
            <div className="prize">
              {open && <Pixel sprite={ITEM_SPRITES[treasure.id]} size={96} box={16} label={t(`items.${treasure.id}`)} className="item" />}
              <Gift char={treasure.char} open={open} scale={1.3} className="wrap" />
              {open && Array.from({ length: SPARKS }, (_, k) => (
                <i key={k} className="spark" style={{ '--a': `${(360 / SPARKS) * k}deg`, animationDelay: `${1 + (k % 5) * 0.18}s` } as CSSProperties}>✦</i>
              ))}
            </div>
            <Chibi id="yomi" mood="hold" />
          </div>
        )}
      </div>
      {open ? (
        <div className="info">
          <p className="stars">
            {Array.from({ length: r }, (_, k) => <span key={k} style={{ animationDelay: `${(REVEAL_MS + 300 + k * STAR_STEP_MS) / 1000}s` }}>★</span>)}
          </p>
          <h3>{t(`items.${treasure.id}`)}</h3>
          <p className={isNew ? 'new' : 'dup'}>{isNew ? t('new') : t('dup', { n: shards })}</p>
          <button className="go" onClick={() => { SE.tap(); onZukan(); }}>{t('toZukan')}</button>
          <button className="sub2" onClick={() => { SE.tap(); onClose(); }}>{t('close')}</button>
        </div>
      ) : (
        <div className="tap">
          {phase === 'shut' && <p>{t('chestLeft', { name: t(`chars.${treasure.char}.name`) })}</p>}
          <p className="blink">{phase === 'shut' ? t('chestTap') : '…'}</p>
        </div>
      )}
    </div>
  );
}
