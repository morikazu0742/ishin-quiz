import type { CSSProperties } from 'react';
import { Avatar } from './Avatar';
import type { CharId } from './chars';

// 中心から8方向に割れる破片。clip-path の三角形と、飛んでいく向き
const SHARDS = Array.from({ length: 8 }, (_, k) => {
  const at = (deg: number) => {
    const r = (deg * Math.PI) / 180;
    return `${50 + 75 * Math.cos(r)}% ${50 + 75 * Math.sin(r)}%`;
  };
  const mid = ((k + 0.5) * 45 * Math.PI) / 180;
  return {
    clipPath: `polygon(50% 50%, ${at(k * 45)}, ${at((k + 1) * 45)})`,
    '--dx': `${Math.round(Math.cos(mid) * 46)}px`,
    '--dy': `${Math.round(Math.sin(mid) * 46 + 18)}px`,
    '--r': `${(k % 2 ? 1 : -1) * (25 + k * 9)}deg`,
  } as CSSProperties;
});

const Silhouette = ({ id, size }: { id: CharId; size: number }) => (
  <span className="silo"><Avatar id={id} size={size} /></span>
);

/** 出会うまでは黒い影。breaking のあいだ影が砕けて本当の顔が見える */
export function Seal({ id, size, sealed, breaking }: { id: CharId; size: number; sealed: boolean; breaking: boolean }) {
  return (
    <span className={`seal${breaking ? ' breaking' : ''}`} style={{ width: size, height: size }}>
      {sealed ? <Silhouette id={id} size={size} /> : <Avatar id={id} size={size} />}
      {breaking && SHARDS.map((s, k) => <span key={k} className="shard" style={s}><Silhouette id={id} size={size} /></span>)}
    </span>
  );
}
