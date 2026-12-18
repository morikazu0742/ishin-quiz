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

function Head({ id }: { id: CharId }) {
  return (
    <>
      <circle cx="50" cy="56" r="28" fill={SKIN} />
      <g className="eyes">
        <circle cx="39" cy="53" r="3.5" fill={INK} />
        <circle cx="61" cy="53" r="3.5" fill={INK} />
      </g>
      <path d={smiles[id]} stroke={INK} strokeWidth="3.5" fill={id === 'kid' ? '#fff' : 'none'} strokeLinecap="round" strokeLinejoin="round" />
      {features[id]}
    </>
  );
}

export function Avatar({ id, label, size = 72 }: { id: CharId; label?: string; size?: number }) {
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 100 100" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      <circle cx="50" cy="50" r="50" fill={CHAR_COLORS[id]} />
      <Head id={id} />
    </svg>
  );
}

const bodies: Record<CharId, ReactElement> = {
  oji: (
    <>
      <rect x="40" y="124" width="8" height="20" rx="3" fill="#2c3e5c" />
      <rect x="52" y="124" width="8" height="20" rx="3" fill="#2c3e5c" />
      <rect x="30" y="84" width="40" height="44" rx="12" fill="#3d5a88" />
      <path d="M43 84 L50 100 L57 84Z" fill="#fff" />
      <path d="M48 88 L52 88 L53 108 L50 112 L47 108Z" fill="#ff5c6c" />
    </>
  ),
  jk: (
    <>
      <rect x="41" y="128" width="7" height="16" rx="3" fill={SKIN} />
      <rect x="52" y="128" width="7" height="16" rx="3" fill={SKIN} />
      <path d="M32 112 H68 L74 132 H26Z" fill="#2b3566" />
      <rect x="32" y="84" width="36" height="32" rx="11" fill="#fff" stroke="#2b3566" strokeWidth="2" />
      <path d="M34 86 L50 98 L66 86" fill="none" stroke="#2b3566" strokeWidth="5" />
      <path d="M50 98 l-8 6 l2 -10z M50 98 l8 6 l-2 -10z" fill="#ff5c6c" />
    </>
  ),
  baa: (
    <>
      <rect x="40" y="124" width="8" height="20" rx="3" fill="#6b5a8a" />
      <rect x="52" y="124" width="8" height="20" rx="3" fill="#6b5a8a" />
      <rect x="29" y="84" width="42" height="46" rx="14" fill="#8a6fd1" />
      <rect x="45" y="86" width="10" height="42" fill="#b9a6ef" />
      <circle cx="50" cy="96" r="2" fill="#fff" />
      <circle cx="50" cy="108" r="2" fill="#fff" />
    </>
  ),
  kid: (
    <>
      <rect x="40" y="126" width="8" height="18" rx="3" fill={SKIN} />
      <rect x="52" y="126" width="8" height="18" rx="3" fill={SKIN} />
      <rect x="35" y="112" width="30" height="18" rx="5" fill="#2b6cb0" />
      <rect x="32" y="84" width="36" height="32" rx="11" fill="#f39c32" />
      <text x="50" y="106" textAnchor="middle" fontSize="14" fontWeight="800" fill="#fff">1</text>
    </>
  ),
};

export type Mood = 'idle' | 'hit' | 'miss' | 'wave';

/** 2頭身の全身。mood で動きが変わる（CSS の .chibi.*） */
export function Chibi({ id, label, mood = 'idle' }: { id: CharId; label?: string; mood?: Mood }) {
  return (
    <svg className={`chibi ${mood}`} viewBox="0 0 100 150" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      <ellipse className="shadow" cx="50" cy="146" rx="26" ry="4" fill="rgba(0,0,0,.15)" />
      <g className="body">
        <circle className="arm l" cx="27" cy="104" r="7" fill={SKIN} />
        <circle className="arm r" cx="73" cy="104" r="7" fill={SKIN} />
        {bodies[id]}
        <g className="head">
          <Head id={id} />
        </g>
      </g>
    </svg>
  );
}
