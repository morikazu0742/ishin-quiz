import { useEffect, useState } from 'react';
import { SE } from '../lib/sound';

const SPIN_MS = 700;
const STEP_MS = 420;
const FRAME_MS = 60;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 全桁がじゃらじゃら回ってから、左の桁から1つずつ「どん！」と止まる */
export function ScoreRoll({ value, unit, onDone }: { value: number; unit: string; onDone: () => void }) {
  const digits = String(value).split('').map(Number);
  const [fixed, setFixed] = useState(() => (reduced() ? digits.length : 0));
  const [spin, setSpin] = useState(digits);

  useEffect(() => {
    if (fixed >= digits.length) {
      onDone();
      return;
    }
    const roll = setInterval(() => {
      setSpin(digits.map(() => Math.floor(Math.random() * 10)));
      SE.roll();
    }, FRAME_MS);
    const stop = setTimeout(() => {
      SE.don();
      setFixed((f) => f + 1);
    }, fixed === 0 ? SPIN_MS : STEP_MS);
    return () => { clearInterval(roll); clearTimeout(stop); };
  }, [fixed]);

  const landed = fixed >= digits.length;
  return (
    <p className={`pct roll${landed ? ' landed' : ''}`} aria-label={`${value}${unit}`}>
      {digits.map((d, k) => (
        <span key={k} className={k < fixed ? 'fix' : 'spin'} aria-hidden>{k < fixed ? d : spin[k]}</span>
      ))}
      <small aria-hidden>{unit}</small>
    </p>
  );
}
