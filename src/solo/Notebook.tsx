import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import sheet from '../assets/notebook.png';
import { SE } from '../lib/sound';

/** めくりのコマ（notebook.png の 1, 2 コマ目）を出す時間。最後の値で新しいページに戻る */
const TURN_MS = [90, 90, 110];
const SWIPE_PX = 40;
/** ページの左右この割合をタップするとめくる */
const EDGE = 0.2;

/**
 * 革表紙の手帳。1ページずつ中身（children）を差し替え、スワイプか端のタップでめくる。
 * 真ん中のタップは onTap に渡す（ボタンの上のタップは除く）
 */
export function Notebook({ page, total, onTurn, onTap, children }: {
  page: number;
  total: number;
  onTurn: (page: number) => void;
  onTap: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation('solo');
  const [frame, setFrame] = useState(0);
  const turning = useRef(false);
  const down = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const turn = (dir: 1 | -1) => {
    const next = page + dir;
    if (turning.current || next < 0 || next >= total) return;
    turning.current = true;
    SE.page();
    // 前へ戻るときは、めくれた紙が戻ってくる向きにコマを逆に流す
    const frames = dir > 0 ? [1, 2] : [2, 1];
    setFrame(frames[0]);
    let at = TURN_MS[0];
    timers.current = [
      setTimeout(() => setFrame(frames[1]), at),
      setTimeout(() => { setFrame(0); onTurn(next); turning.current = false; }, (at += TURN_MS[1]) + TURN_MS[2]),
    ];
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') turn(1);
      if (e.key === 'ArrowLeft') turn(-1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  return (
    <div
      className="notebook"
      data-turning={frame !== 0 || undefined}
      style={{ '--sheet': `url(${sheet})`, '--frame': frame } as CSSProperties}
      onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY }; swiped.current = false; }}
      // スワイプの指がボタンの上で離れても、そのボタンは押さない
      onClickCapture={(e) => { if (swiped.current) e.stopPropagation(); }}
      onPointerCancel={() => { down.current = null; }}
      onPointerUp={(e) => {
        const d = down.current;
        down.current = null;
        if (!d) return;
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - d.y)) { swiped.current = true; turn(dx < 0 ? 1 : -1); return; }
        if ((e.target as Element).closest('button, a')) return;
        const box = e.currentTarget.getBoundingClientRect();
        const fx = (e.clientX - box.left) / box.width;
        if (fx < EDGE) turn(-1);
        else if (fx > 1 - EDGE) turn(1);
        else if (!turning.current) onTap();
      }}
    >
      <div className="leaf">{children}</div>
      <button className="turn prev" aria-label={t('book.prev')} disabled={page === 0} onClick={() => turn(-1)}>‹</button>
      <button className="turn next" aria-label={t('book.next')} disabled={page === total - 1} onClick={() => turn(1)}>›</button>
      <span className="folio">{t('book.page', { n: page + 1, total })}</span>
    </div>
  );
}
