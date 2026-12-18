import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { shareImage } from '../lib/share';
import { SE } from '../lib/sound';
import { tierOfCard } from './cards';
import { renderShareImage, SHARE_URL } from './shareImage';

export interface ShareInfo {
  pct: number;
  who?: string;
  message?: string;
}

export function ShareButton({ cardId, pct, who, message, className = 'sharebtn' }: ShareInfo & { cardId: string; className?: string }) {
  const { t, i18n } = useTranslation('cards');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const share = async () => {
    SE.tap();
    setBusy(true);
    setFailed(false);
    const [cardName, cardLine] = t(`cards.${cardId}`, { returnObjects: true }) as [string, string];
    try {
      const canvas = await renderShareImage({
        cardId,
        pct,
        who,
        cardName,
        cardLine,
        title: t('ui:meta.title'),
        rateLabel: t('share.rate'),
        message,
        tierName: (t('tiers', { returnObjects: true }) as string[])[tierOfCard(cardId)],
        packName: t('packName'),
        footer: t('share.footer'),
        lang: i18n.language,
      });
      await shareImage(canvas, t('share.text', { pct, card: cardName, url: SHARE_URL }));
    } catch (e) {
      console.warn('share', e);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button className={className} onClick={share} disabled={busy}>
        <i>📤</i>{t(busy ? 'share.busy' : 'share.btn')}
      </button>
      {failed && <p className="sharefail">{t('share.failed')}</p>}
    </>
  );
}
