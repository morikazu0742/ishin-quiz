import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import { SE } from '../lib/sound';
import { Pixel } from '../solo/Pixel';
import { CardFace, Tilt } from './CardFace';
import { ALL_CARDS, CARDS_BY_TIER, loadAlbum, type Tier } from './cards';
import { CARD_SPRITES } from './sprites';

export function Album({ fresh, onBack }: { fresh?: string; onBack: () => void }) {
  const { t } = useTranslation('cards');
  const [album] = useState(loadAlbum);
  const [open, setOpen] = useState<string>();
  const tiers = t('tiers', { returnObjects: true }) as string[];
  const have = ALL_CARDS.filter((id) => album[id]).length;

  return (
    <section id="album">
      <div className="ph">
        <button className="ib" aria-label={t('back')} onClick={() => { SE.tap(); onBack(); }}><BackIcon /></button>
        <h2>{t('album')}</h2>
        <span className="count">{`${have}/${ALL_CARDS.length}`}</span>
      </div>
      <p className="help">{t('albumHelp')}</p>
      {([4, 3, 2, 1, 0] as Tier[]).map((tier) => (
        <div key={tier} className="card">
          <p className={`tier-name t${tier}`}>{'◆'.repeat(tier + 1)} {tiers[tier]}</p>
          <div className="mini-row">
            {CARDS_BY_TIER[tier].map((id) => {
              const n = album[id] ?? 0;
              const name = n ? (t(`cards.${id}`, { returnObjects: true }) as string[])[0] : t('unknown');
              return (
                <button
                  key={id}
                  className={`mini t${tier}${n ? '' : ' none'}${id === fresh ? ' fresh' : ''}`}
                  disabled={!n}
                  onClick={() => { SE.tap(); setOpen(id); }}
                >
                  <Pixel sprite={CARD_SPRITES[id]} size={44} box={16} silhouette={!n} />
                  <b>{name}</b>
                  {n > 1 && <i className="dup">×{n}</i>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {open && (
        <div className="cpack flipped viewer" role="dialog" aria-modal="true" onClick={() => setOpen(undefined)}>
          <div className="stage">
            <div className="card3d" onClick={(e) => e.stopPropagation()}>
              <Tilt className="live"><CardFace id={open} /></Tilt>
            </div>
          </div>
          <div className="cp-ui">
            <button className="sub2" onClick={() => { SE.tap(); setOpen(undefined); }}>{t('close')}</button>
          </div>
        </div>
      )}
    </section>
  );
}
