import { useEffect, useState, type CSSProperties } from 'react';
import counter from '../assets/counter.png';
import room from '../assets/room-tall.png';
import notebook from '../assets/yomi-notebook.png';
import { SE } from '../lib/sound';

const SEEN = 'ishinInsideSeen';
// 手帳を開く4コマの切り替え時刻、手帳へ寄り始める時刻、選択画面へ移る時刻（ms）
const FIRST = { poses: [0, 550, 800, 1050], zoom: 1350, done: 1850 };
const AGAIN = { poses: [0, 120, 240, 360], zoom: 480, done: 880 };

/** 店に入ってから相談相手選びまでの店内。カウンターの奥でヨミが手帳を開き、手帳に寄って選択画面へ */
export function Inside({ onDone }: { onDone: () => void }) {
  const [plan] = useState(() => (localStorage.getItem(SEEN) ? AGAIN : FIRST));
  const [pose, setPose] = useState(0);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    localStorage.setItem(SEEN, '1');
    const ids = [
      ...plan.poses.map((at, k) => setTimeout(() => setPose(k), at)),
      setTimeout(() => { SE.flip(); setZoom(true); }, plan.zoom),
      setTimeout(onDone, plan.done),
    ];
    return () => ids.forEach(clearTimeout);
  }, [plan, onDone]);

  return (
    <div className={`inside${zoom ? ' zoom' : ''}`} onClick={onDone}>
      <div className="stage">
        <img className="room" src={room} alt="" />
        <span className="yomi" style={{ '--sheet': `url(${notebook})`, '--x': `${(pose * 100) / 3}%` } as CSSProperties} />
        <img className="bar" src={counter} alt="" />
      </div>
    </div>
  );
}
