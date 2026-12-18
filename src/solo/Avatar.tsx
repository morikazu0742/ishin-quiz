import type { CSSProperties } from 'react';
import sheet from '../assets/chars.png';
import yomiSheet from '../assets/yomi.png';
import { CHAR_COLORS, CHARS, type CharId } from './chars';

/** chars.png（scripts/chars-sprite.py で作る）: 1行 = 1キャラ、1コマ 40×48 */
const CELL_W = 40;
const CELL_H = 48;
const COLS = 19;

/** 頭のまわり 30×30 を丸く切り抜く */
const HEAD = { x: 5, y: 2, size: 30 };

const row = (id: CharId) => CHARS.indexOf(id);

export function Avatar({ id, label, size = 72 }: { id: CharId; label?: string; size?: number }) {
  const k = size / HEAD.size;
  const style: CSSProperties = {
    width: size,
    height: size,
    backgroundColor: CHAR_COLORS[id],
    backgroundImage: `url(${sheet})`,
    backgroundSize: `${COLS * CELL_W * k}px ${CHARS.length * CELL_H * k}px`,
    backgroundPosition: `${-HEAD.x * k}px ${-(row(id) * CELL_H + HEAD.y) * k}px`,
  };
  return <span className="avatar" style={style} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label} />;
}

export type Mood = 'idle' | 'hit' | 'miss' | 'wave' | 'hold';

/** ドット絵の全身。mood ごとのコマ送りは CSS の .chibi.* */
export function Chibi({ id, label, mood = 'idle' }: { id: CharId | 'yomi'; label?: string; mood?: Mood }) {
  const style = id === 'yomi'
    ? { '--sheet': `url(${yomiSheet})`, '--rows': 1, '--y': '0%' }
    : { '--sheet': `url(${sheet})`, '--rows': CHARS.length, '--y': `${(row(id) * 100) / (CHARS.length - 1)}%` };
  return (
    <span
      className={`chibi ${mood}${id === 'yomi' ? ' tall' : ''}`}
      style={style as CSSProperties}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
    />
  );
}
