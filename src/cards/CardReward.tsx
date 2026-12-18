import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SE } from '../lib/sound';
import { Pixel } from '../solo/Pixel';
import { CardPack } from './CardPack';
import { drawCard, type Pull } from './cards';
import { CARD_SPRITES } from './sprites';

/** 結果画面に置く「カードパックを開ける」ボタン。1ゲームにつき1枚 */
export function CardReward({ pct, onAlbum }: { pct: number; onAlbum?: (fresh?: string) => void }) {
  const { t } = useTranslation('cards');
  const [pull, setPull] = useState<Pull>();
  const [opening, setOpening] = useState(false);
  const [seen, setSeen] = useState(false);

  const start = () => {
    SE.tap();
    if (!pull) setPull(drawCard(pct));
    setOpening(true);
  };

  return (
    <>
      {pull && !opening ? (
        <button className={`gotcard t${pull.tier}`} onClick={() => { SE.tap(); setOpening(true); }}>
          <Pixel sprite={CARD_SPRITES[pull.id]} size={40} box={16} />
          <span>
            <small>{t('got')}</small>
            {(t(`cards.${pull.id}`, { returnObjects: true }) as string[])[0]}
          </span>
        </button>
      ) : (
        <button className="packbtn" onClick={start}><i>🎴</i>{t('packBtn')}</button>
      )}
      {opening && pull && (
        <CardPack
          pull={pull}
          pct={pct}
          opened={seen}
          onClose={() => { setOpening(false); setSeen(true); }}
          onAlbum={onAlbum && (() => onAlbum(pull.isNew ? pull.id : undefined))}
        />
      )}
    </>
  );
}
