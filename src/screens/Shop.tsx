import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import coffee from '../assets/yomi-coffee.png';
import shop from '../assets/shop.png';
import { Chibi } from '../solo/Avatar';
import { CHAR_COLORS } from '../solo/chars';
import { dailyChar } from '../solo/daily';

/** ヨミが店から出てきて缶コーヒー片手に空を見上げ、今日の相談者がやってくる。1セッション1回だけ通しで流す */
const STEPS = [
  { at: 0, frame: 0 }, // 扉から出てくる
  { at: 1300, frame: 1 }, // 夜空を見上げる
  { at: 3600, frame: 2 }, // 飲む
  { at: 4500, frame: 3 }, // ひと息
  { at: 5600, frame: 4 }, // 相談者に気づいて振り向く
];
const SEEN = 'ishinOpeningSeen';

export function Shop() {
  const { t } = useTranslation();
  const { t: ts } = useTranslation('solo');
  const guest = dailyChar();
  const [step, setStep] = useState(() =>
    sessionStorage.getItem(SEEN) || matchMedia('(prefers-reduced-motion: reduce)').matches ? STEPS.length - 1 : -1,
  );
  const done = step === STEPS.length - 1;

  useEffect(() => {
    if (done) return;
    sessionStorage.setItem(SEEN, '1');
    const timers = STEPS.map((s, k) => setTimeout(() => setStep(k), s.at + 50));
    return () => timers.forEach(clearTimeout);
  }, [done]);

  const sign = t('mode.sign');
  // 縦書きの看板に収まる大きさ。かな・漢字は1文字、英数字は約半分で数える
  const ems = [...sign].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 1 : 0.62), 0);
  const frame = STEPS[Math.max(step, 0)].frame;
  return (
    <div className="shop" role="img" aria-label={t('mode.shopAlt')} onClick={() => setStep(STEPS.length - 1)}>
      <img src={shop} alt="" />
      <b className="sign" style={{ '--fs': `min(4.2cqw, ${(9 / ems).toFixed(2)}cqw)` } as CSSProperties}>{sign}</b>
      <div className={`fig y${step < 0 ? ' out' : ''}`}>
        <span className="coffee" style={{ '--sheet': `url(${coffee})`, '--x': `${frame * 25}%` } as CSSProperties} />
      </div>
      {step >= 3 && <div className="fig g"><Chibi id={guest} mood="wave" /></div>}
      {(step === 1 || step === 2) && <p className="say sky">{t('mode.sky')}</p>}
      {done && <p className="say yomi">{t('mode.yomi')}</p>}
      {done && <p className="say guest" style={{ borderColor: CHAR_COLORS[guest] }}>{ts(`chars.${guest}.ready`)}</p>}
    </div>
  );
}
