import { useId } from 'react';
import { CHAR_COLORS, type CharId } from './chars';
import { SpritePaths } from './Pixel';
import { CHAR_SPRITES, HEAD_ROWS } from './sprites';

const W = 20;
const H = 24;

export function Avatar({ id, label, size = 72 }: { id: CharId; label?: string; size?: number }) {
  const clip = useId();
  return (
    <svg className="avatar" width={size} height={size} viewBox="-1 -3 22 22" shapeRendering="crispEdges" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      <clipPath id={clip}><circle cx="10" cy="8" r="11" /></clipPath>
      <circle cx="10" cy="8" r="11" fill={CHAR_COLORS[id]} shapeRendering="geometricPrecision" />
      <g clipPath={`url(#${clip})`}>
        <SpritePaths sprite={CHAR_SPRITES[id]} to={HEAD_ROWS + 4} />
      </g>
    </svg>
  );
}

export type Mood = 'idle' | 'hit' | 'miss' | 'wave';

/** ドット絵の全身。mood で動きが変わる（CSS の .chibi.*） */
export function Chibi({ id, label, mood = 'idle' }: { id: CharId; label?: string; mood?: Mood }) {
  const sprite = CHAR_SPRITES[id];
  return (
    <svg className={`chibi ${mood}`} viewBox={`-2 -2 ${W + 4} ${H + 3}`} shapeRendering="crispEdges" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      <ellipse className="shadow" cx={W / 2} cy={H + 0.3} rx="7" ry="1" fill="rgba(0,0,0,.15)" shapeRendering="geometricPrecision" />
      <g className="body">
        <SpritePaths sprite={sprite} from={HEAD_ROWS} />
        <g className="head">
          <SpritePaths sprite={sprite} to={HEAD_ROWS} />
        </g>
      </g>
    </svg>
  );
}
