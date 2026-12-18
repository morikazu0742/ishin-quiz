import { useRef, type PointerEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pixel } from '../solo/Pixel';
import { ALL_CARDS, tierOfCard } from './cards';
import { CARD_SPRITES } from './sprites';

export function CardFace({ id }: { id: string }) {
  const { t } = useTranslation('cards');
  const tier = tierOfCard(id);
  const [name, line] = t(`cards.${id}`, { returnObjects: true }) as [string, string];
  return (
    <div className={`tcard front t${tier}`}>
      <div className="tc-top">
        <span>{(t('tiers', { returnObjects: true }) as string[])[tier]}</span>
        <i>{'◆'.repeat(tier + 1)}</i>
      </div>
      <div className="tc-art"><Pixel sprite={CARD_SPRITES[id]} size={120} box={16} label={name} /></div>
      <b className="tc-name">{name}</b>
      <p className="tc-line">{line}</p>
      <div className="tc-foot"><span>{t('packName')}</span><span>{`No.${String(ALL_CARDS.indexOf(id) + 1).padStart(2, '0')}`}</span></div>
      {tier >= 3 && <div className="tc-holo" />}
      <div className="tc-glare" />
    </div>
  );
}

export function CardBack() {
  const { t } = useTranslation('cards');
  return (
    <div className="tcard back">
      <div className="tb-logo"><i /><i /><b>♥</b></div>
      <span>{t('packName')}</span>
    </div>
  );
}

/** 指やマウスの位置でカードを傾け、ホロとツヤを動かす */
export function Tilt({ children, className = '' }: { children: ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent) => {
    const r = el.current!.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.current!.style.setProperty('--rx', `${(0.5 - y) * 22}deg`);
    el.current!.style.setProperty('--ry', `${(x - 0.5) * 26}deg`);
    el.current!.style.setProperty('--mx', `${x * 100}%`);
    el.current!.style.setProperty('--my', `${y * 100}%`);
  };
  const reset = () => ['--rx', '--ry', '--mx', '--my'].forEach((v) => el.current?.style.removeProperty(v));
  return (
    <div ref={el} className={`tilt ${className}`} onPointerMove={move} onPointerLeave={reset}>
      {children}
    </div>
  );
}
