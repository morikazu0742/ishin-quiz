import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import shop from '../assets/shop.png';
import { Chibi } from '../solo/Avatar';
import { CHAR_COLORS } from '../solo/chars';
import { dailyChar } from '../solo/daily';

/** トップの店先。看板とのれんの文字は言語ごとに重ねる（絵は scripts/shop-sprite.py） */
export function Shop() {
  const { t } = useTranslation();
  const { t: ts } = useTranslation('solo');
  const guest = dailyChar();
  const sign = t('mode.sign');
  // 看板の幅に収まる大きさ。かな・漢字は1文字、英数字は約半分の幅で数える
  const ems = [...sign].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 1 : 0.62), 0);
  return (
    <div className="shop" role="img" aria-label={t('mode.shopAlt')}>
      <img src={shop} alt="" />
      <b className="sign" style={{ '--fs': `min(5.4cqw, ${(31 / ems).toFixed(2)}cqw)` } as CSSProperties}>{sign}</b>
      <b className="mon">{t('mode.mon')}</b>
      <div className="who yomi">
        <p className="say">{t('mode.yomi')}</p>
        <Chibi id="yomi" />
      </div>
      <div className="who guest">
        <p className="say" style={{ borderColor: CHAR_COLORS[guest] }}>{ts(`chars.${guest}.ready`)}</p>
        <Chibi id={guest} mood="wave" />
      </div>
    </div>
  );
}
