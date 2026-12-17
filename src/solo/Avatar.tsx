import type { ReactElement } from 'react';
import { CHAR_COLORS, type CharId } from './chars';

const SKIN = '#ffdcbf';
const INK = '#1f1a2e';

const features: Record<CharId, ReactElement> = {
  oji: (
    <>
      <path d="M24 50 Q22 34 30 30 M76 50 Q78 34 70 30" stroke="#555" strokeWidth="6" fill="none" strokeLinecap="round" />
      <rect x="31" y="46" width="15" height="11" rx="4" fill="none" stroke={INK} strokeWidth="3" />
      <rect x="54" y="46" width="15" height="11" rx="4" fill="none" stroke={INK} strokeWidth="3" />
      <path d="M46 51 H54" stroke={INK} strokeWidth="3" />
      <path d="M38 69 Q50 62 62 69 Q50 66 38 69Z" fill="#555" stroke="#555" strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  jk: (
    <>
      <path d="M22 52 Q20 20 50 20 Q80 20 78 52 L80 82 L70 82 L70 44 Q50 40 30 44 L30 82 L20 82Z" fill="#3b2a24" />
      <path d="M66 22 l10 -8 v16z M66 22 l-6 -10 v18z" fill="#ff5c6c" />
    </>
  ),
  baa: (
    <>
      <circle cx="50" cy="17" r="10" fill="#cfcfd6" />
      <path d="M22 54 Q20 24 50 24 Q80 24 78 54 Q72 36 50 34 Q28 36 22 54Z" fill="#cfcfd6" />
      <circle cx="39" cy="53" r="7" fill="none" stroke={INK} strokeWidth="2.5" />
      <circle cx="61" cy="53" r="7" fill="none" stroke={INK} strokeWidth="2.5" />
    </>
  ),
  kid: (
    <>
      <path d="M22 42 Q24 18 50 18 Q76 18 78 42Z" fill="#ff5c6c" />
      <path d="M50 42 H90 Q88 48 78 48 H50Z" fill="#e0404f" />
      <circle cx="50" cy="18" r="4" fill="#fff" />
    </>
  ),
};

const smiles: Record<CharId, string> = {
  oji: 'M42 74 Q50 78 58 74',
  jk: 'M41 70 Q50 79 59 70',
  baa: 'M41 70 Q50 78 59 70',
  kid: 'M39 68 Q50 82 61 68Z',
};

export function Avatar({ id, label, size = 72 }: { id: CharId; label?: string; size?: number }) {
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 100 100" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      <circle cx="50" cy="50" r="50" fill={CHAR_COLORS[id]} />
      <circle cx="50" cy="56" r="28" fill={SKIN} />
      <circle cx="39" cy="53" r="3.5" fill={INK} />
      <circle cx="61" cy="53" r="3.5" fill={INK} />
      <path d={smiles[id]} stroke={INK} strokeWidth="3.5" fill={id === 'kid' ? '#fff' : 'none'} strokeLinecap="round" strokeLinejoin="round" />
      {features[id]}
    </svg>
  );
}
