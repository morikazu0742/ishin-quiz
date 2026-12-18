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
  rei: (
    <>
      <path d="M24 48 Q22 30 34 26 L30 44Z M76 48 Q78 30 66 26 L70 44Z" fill="#2b2b33" />
      <path d="M20 40 Q22 14 50 14 Q78 14 80 40Z" fill="#8a6a45" />
      <path d="M30 22 L70 22 M26 31 L74 31 M40 15 L38 40 M60 15 L62 40" stroke="#6b4f30" strokeWidth="2" />
      <path d="M16 40 H84 Q82 46 72 46 H28 Q18 46 16 40Z" fill="#6b4f30" />
      <path d="M33 48 L45 46 M55 46 L67 48" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  luna: (
    <>
      <path d="M20 60 Q16 18 50 16 Q84 18 80 60 Q80 86 72 92 L68 50 Q50 40 32 50 L28 92 Q20 86 20 60Z" fill="#3a2f6b" />
      <path d="M26 40 Q50 28 74 40" stroke="#f5c542" strokeWidth="3" fill="none" />
      <circle cx="50" cy="33" r="5" fill="#f5c542" />
      <circle cx="23" cy="66" r="4" fill="none" stroke="#f5c542" strokeWidth="2.5" />
      <circle cx="77" cy="66" r="4" fill="none" stroke="#f5c542" strokeWidth="2.5" />
      <path d="M35 49 Q39 46 43 49 M57 49 Q61 46 65 49" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
};

const smiles: Record<CharId, string> = {
  oji: 'M42 74 Q50 78 58 74',
  jk: 'M41 70 Q50 79 59 70',
  baa: 'M41 70 Q50 78 59 70',
  kid: 'M39 68 Q50 82 61 68Z',
  rei: 'M43 72 Q52 75 58 70',
  luna: 'M43 70 Q50 75 57 70',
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
  rei: (
    <>
      <rect x="40" y="124" width="8" height="20" rx="3" fill="#3b3b44" />
      <rect x="52" y="124" width="8" height="20" rx="3" fill="#3b3b44" />
      <path d="M30 96 Q30 84 42 84 H58 Q70 84 70 96 L72 130 H28Z" fill="#c9a66b" />
      <path d="M42 84 L50 98 L58 84 M50 98 V130" stroke="#8a6a45" strokeWidth="2.5" fill="none" />
      <rect x="29" y="110" width="42" height="5" fill="#8a6a45" />
      <circle cx="44" cy="104" r="2" fill="#6b4f30" /><circle cx="44" cy="122" r="2" fill="#6b4f30" />
    </>
  ),
  luna: (
    <>
      <path d="M32 90 Q32 84 42 84 H58 Q68 84 68 90 L76 144 H24Z" fill="#3a2f6b" />
      <path d="M58 104 a10 10 0 1 0 0 16 a8 8 0 1 1 0 -16Z" fill="#f5c542" />
      <circle cx="40" cy="128" r="2" fill="#f5c542" /><circle cx="46" cy="100" r="1.6" fill="#f5c542" />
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
