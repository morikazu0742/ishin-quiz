import { PAL, type Sprite } from './sprites';

const SILHOUETTE = 'rgb(31 26 46 / .18)';

/** 横に続く同じ色のドットを1本の path にまとめる（ドット1つずつ rect を置くと重い） */
export function SpritePaths({ sprite, from = 0, to = sprite.rows.length, dy = 0, flat }: {
  sprite: Sprite;
  from?: number;
  to?: number;
  dy?: number;
  flat?: string;
}) {
  const d = new Map<string, string>();
  sprite.rows.slice(from, to).forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const c = row[x];
      let n = 1;
      while (row[x + n] === c) n++;
      if (c !== '.') {
        const fill = flat ?? sprite.pal?.[c] ?? PAL[c];
        d.set(fill, `${d.get(fill) ?? ''}M${x} ${y + from + dy}h${n}v1h-${n}z`);
      }
      x += n;
    }
  });
  return <>{[...d].map(([fill, path]) => <path key={fill} d={path} fill={fill} />)}</>;
}

/** box を渡すと、その正方形の真ん中に置く（大きさの違うお宝を同じ枠に並べるため） */
export function Pixel({ sprite, size, box, silhouette, className, label }: {
  sprite: Sprite;
  size: number;
  box?: number;
  silhouette?: boolean;
  className?: string;
  label?: string;
}) {
  const w = sprite.rows[0].length;
  const h = sprite.rows.length;
  const vw = box ?? w;
  const vh = box ?? h;
  return (
    <svg
      className={className}
      width={size}
      height={(size * vh) / vw}
      viewBox={`${(w - vw) / 2} ${(h - vh) / 2} ${vw} ${vh}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
    >
      <SpritePaths sprite={sprite} flat={silhouette ? SILHOUETTE : undefined} />
    </svg>
  );
}
