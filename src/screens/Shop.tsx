import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import coffee from '../assets/yomi-coffee.png';
import duel from '../assets/yomi-duel.png';
import shop from '../assets/shop.png';
import { Chibi } from '../solo/Avatar';
import { SE } from '../lib/sound';
import { CHAR_COLORS, FINAL } from '../solo/chars';
import { dailyChar } from '../solo/daily';
import { finalArrives, meetFinal } from '../solo/final';

/** ヨミが店から出てきて缶コーヒー片手に空を見上げ、今日の相談者がやってくる。1セッション1回だけ通しで流す */
const STEPS = [
  { at: 0, frame: 0 }, // 扉から出てくる
  { at: 1300, frame: 1 }, // 夜空を見上げる
  { at: 3600, frame: 2 }, // 飲む
  { at: 4500, frame: 3 }, // ひと息
  { at: 5600, frame: 4 }, // 相談者に気づいて振り向く
];
const SEEN = 'ishinOpeningSeen';

/** onFinal: 灰島が現れたあと、店に通したとき */
export function Shop({ onFinal }: { onFinal: () => void }) {
  const { t } = useTranslation();
  const { t: ts } = useTranslation('solo');
  // 灰島が来る夜だけは、見たことがあってもオープニングを必ず流す
  const [final] = useState(finalArrives);
  const guest = final ? FINAL : dailyChar();
  const [step, setStep] = useState(() =>
    !final && (sessionStorage.getItem(SEEN) || matchMedia('(prefers-reduced-motion: reduce)').matches) ? STEPS.length - 1 : -1,
  );
  const [line, setLine] = useState(0);
  const lines = final ? (ts('final.arrive', { returnObjects: true }) as [string, string][]) : [];
  const done = step === STEPS.length - 1;

  const tap = () => {
    if (!done) { setStep(STEPS.length - 1); return; }
    if (!final) return;
    SE.tap();
    if (line + 1 < lines.length) { setLine(line + 1); return; }
    meetFinal();
    localStorage.setItem('ishinSoloChar', FINAL);
    onFinal();
  };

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
  const facing = final && done && line > 0;
  const [who, said] = lines[line] ?? [];
  return (
    <div className={`shop${final ? ' final' : ''}`} role="img" aria-label={t('mode.shopAlt')} onClick={tap}>
      <img src={shop} alt="" />
      <b className="sign" style={{ '--fs': `min(4.2cqw, ${(9 / ems).toFixed(2)}cqw)` } as CSSProperties}>{sign}</b>
      <div className={`fig y${step < 0 ? ' out' : ''}`}>
        <span className="coffee" style={{ '--sheet': `url(${facing ? duel : coffee})`, '--x': `${facing ? 0 : frame * 25}%` } as CSSProperties} />
      </div>
      {step >= 3 && <div className="fig g"><Chibi id={guest} mood={final ? 'idle' : 'wave'} /></div>}
      {(step === 1 || step === 2) && <p className="say sky">{t('mode.sky')}</p>}
      {done && !final && <p className="say yomi">{t('mode.yomi')}</p>}
      {done && !final && <p className="say guest" style={{ borderColor: CHAR_COLORS[guest] }}>{ts(`chars.${guest}.ready`)}</p>}
      {done && final && (
        <p key={line} className={`say ${who === 'yomi' ? 'yomi' : 'guest'}`} style={who === 'yomi' ? undefined : { borderColor: CHAR_COLORS[guest] }}>{said}</p>
      )}
      {done && final && line === lines.length - 1 && <p className="say enter">☝ {ts('final.enter')}</p>}
    </div>
  );
}
