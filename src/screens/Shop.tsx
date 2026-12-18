import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import shop from '../assets/shop.png';
import shopFront from '../assets/shop-front.png';
import { Chibi } from '../solo/Avatar';
import { CHAR_COLORS } from '../solo/chars';
import { dailyChar } from '../solo/daily';

/** トップの店先。ヨミは窓の奥のカウンターに立ち、今日の相談者が扉の前に来る（絵は scripts/shop-sprite.py） */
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
      <div className="who y"><Chibi id="yomi" /></div>
      <img src={shopFront} alt="" />
      <div className="who g"><Chibi id={guest} mood="wave" /></div>
      <b className="sign" style={{ '--fs': `min(3.6cqw, ${(19 / ems).toFixed(2)}cqw)` } as CSSProperties}>{sign}</b>
      <p className="say yomi">{t('mode.yomi')}</p>
      <p className="say guest" style={{ borderColor: CHAR_COLORS[guest] }}>{ts(`chars.${guest}.ready`)}</p>
    </div>
  );
}
