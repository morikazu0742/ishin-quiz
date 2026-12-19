import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SE } from '../lib/sound';
import counter from '../assets/counter.png';
import countertop from '../assets/countertop.png';
import room from '../assets/room-tall.png';
import { Chibi } from './Avatar';
import { Gift, giftKind } from './Gift';
import { Pixel } from './Pixel';
import { ITEM_SPRITES } from './sprites';
import type { Treasure } from './treasure';

const BOW_MS = 1700;
const LOG_MS = 1300;
const STAMP_MS = 700;

export interface Prize {
  treasure: Treasure;
  isNew: boolean;
  shards: number;
  perfect: boolean;
}

type Phase = 'place' | 'bow' | 'open' | 'log';

// 相談者がカウンターに包みを置く → ヨミが会釈して受け取る → タップで包みが開く → 相談記録に書き留めてハンコ
/** brief: 明細書のあとの包み。開いて品を見せたら、帳面には記入せずタップで閉じる */
export function Chest({ prize, start = 'place', brief = false, onClose, onZukan }: { prize: Prize; start?: Phase; brief?: boolean; onClose: () => void; onZukan?: () => void }) {
  const { t } = useTranslation('solo');
  const [phase, setPhase] = useState<Phase>(start);
  const [stamped, setStamped] = useState(false);
  const { treasure, isNew, shards, perfect } = prize;
  const opened = phase === 'open' || phase === 'log';

  useEffect(() => {
    if (phase === 'place') {
      const id = setTimeout(() => setPhase('bow'), BOW_MS);
      return () => clearTimeout(id);
    }
    if (phase === 'open' && !brief) {
      const id = setTimeout(() => setPhase('log'), LOG_MS);
      return () => clearTimeout(id);
    }
    if (phase === 'log') {
      const id = setTimeout(() => { SE.don(); setStamped(true); }, STAMP_MS);
      return () => clearTimeout(id);
    }
  }, [phase, brief]);

  const tap = () => {
    if (phase === 'place' || phase === 'bow') { SE.flip(); setPhase('open'); }
    else if (brief) { SE.tap(); onClose(); }
  };

  return (
    <div className={`chest ${phase}`} role="dialog" aria-modal="true" aria-label={t('chestBtn')} onClick={tap}>
      <img className="room" src={room} alt="" />
      <div className="stage">
        <div className="host"><Chibi id="yomi" mood="idle" /></div>
        {!opened && <div className="guest"><Chibi id={treasure.char} mood="wave" /></div>}
        <div className={`counter ${giftKind(treasure.char)}`}>
          <img className="desk" src={phase === 'log' ? countertop : counter} alt="" />
          <i className="shade" />
          {opened && <Pixel sprite={ITEM_SPRITES[treasure.id]} size={80} box={16} label={t(`items.${treasure.id}`)} className="item" />}
          <Gift char={treasure.char} open={opened} scale={1.3} className="wrap" />
        </div>
      </div>
      {phase === 'log' ? (
        <div className="after">
        <div className="ledger">
          <h2>{t('zukan')}</h2>
          {perfect && <p className="perfect">{t('chestPerfect')}</p>}
          <dl>
            <dt>{t(`chars.${treasure.char}.name`)}</dt>
            <dd>
              <b>{t(`items.${treasure.id}`)}</b>
              <small className="stars" aria-label={`★${treasure.rarity}`}>{'★'.repeat(treasure.rarity)}</small>
            </dd>
          </dl>
          <p className={isNew ? 'new' : 'dup'}>{isNew ? t('new') : t('dup', { n: shards })}</p>
          {stamped && <b className="stamp logged">{t('logged')}</b>}
          <nav>
            {onZukan && <button className="pagelink" onClick={() => { SE.tap(); onZukan(); }}>{t('toZukan')} ›</button>}
            <button className="pagelink" onClick={() => { SE.tap(); onClose(); }}>{t('close')}</button>
          </nav>
        </div>
        </div>
      ) : (
        <div className="tap">
          <p>{opened ? t(`items.${treasure.id}`) : t('chestLeft', { name: t(`chars.${treasure.char}.name`) })}</p>
          {!opened && <p className="hint">{t('chestTap')}</p>}
          {opened && brief && <p className="hint back">{t('backTap')}</p>}
        </div>
      )}
    </div>
  );
}
