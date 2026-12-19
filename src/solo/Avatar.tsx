import type { CSSProperties } from 'react';
import sheet from '../assets/chars.png';
import faces from '../assets/faces.png';
import yomiSheet from '../assets/yomi.png';
import { CHAR_COLORS, CHARS, type CharId } from './chars';

const row = (id: CharId) => CHARS.indexOf(id);

/** 顔アイコン。faces.png（scripts/sprites.py で作る）は1キャラ1マスの縦並び */
export function Avatar({ id, label, size = 72 }: { id: CharId; label?: string; size?: number }) {
  const style: CSSProperties = {
    width: size,
    height: size,
    backgroundColor: CHAR_COLORS[id],
    backgroundImage: `url(${faces})`,
    backgroundSize: `100% ${CHARS.length * 100}%`,
    backgroundPosition: `0 ${(row(id) * 100) / (CHARS.length - 1)}%`,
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
      className={`chibi ${mood}`}
      style={style as CSSProperties}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
    />
  );
}
