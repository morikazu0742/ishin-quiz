import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SE } from '../lib/sound';
import { Avatar } from './Avatar';
import { CHAR_COLORS } from './chars';
import { currentStreak, dailyChar, dayNumber, loadDaily } from './daily';

const untilMidnight = () => {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const min = Math.ceil((next.getTime() - now.getTime()) / 60000);
  return { h: Math.floor(min / 60), m: min % 60 };
};

export function DailyCard({ fresh, onPlay }: { fresh?: boolean; onPlay: () => void }) {
  const { t, i18n } = useTranslation('daily');
  const { t: ts } = useTranslation('solo');
  const [day, setDay] = useState(dayNumber);
  const [left, setLeft] = useState(untilMidnight);
  const char = dailyChar(day);
  const rec = loadDaily();
  const done = rec?.day === day;
  const streak = currentStreak(rec, day);

  useEffect(() => {
    const id = setInterval(() => { setLeft(untilMidnight()); setDay(dayNumber()); }, 30_000);
    return () => clearInterval(id);
  }, []);

  const date = new Intl.DateTimeFormat(i18n.language, { month: 'numeric', day: 'numeric' }).format(new Date());

  return (
    <div className="daily" style={{ borderColor: CHAR_COLORS[char] }}>
      <Avatar id={char} size={52} />
      <div className="body">
        <p className="lbl">
          {t('date', { date })}
          {fresh && <i className="tag new">{t('ui:mode.new')}</i>}
          {streak >= 2 && <i className="tag streak">{t('streak', { n: streak })}</i>}
        </p>
        <h3>{t('title')}</h3>
        <p className="today">{t('who', { name: ts(`chars.${char}.name`) })}</p>
        {done ? (
          <>
            <p className="score">{t('played', { n: rec.score, hits: rec.hits, total: rec.total })}</p>
            <p className="wait">{t('next', left)}</p>
          </>
        ) : (
          <>
            <p className="desc">{t('desc')}</p>
            <button className="go" style={{ background: CHAR_COLORS[char] }} onClick={onPlay}>{t('play')}</button>
          </>
        )}
      </div>
    </div>
  );
}

/** その日はじめてアプリを開いたときだけトップに出す。閉じても、ひとりで遊ぶの画面からいつでも遊べる */
export function DailyModal({ onPlay, onClose }: { onPlay: () => void; onClose: () => void }) {
  const { t } = useTranslation('daily');
  return (
    <div id="modal" role="dialog" aria-modal="true" aria-label={t('title')} onClick={onClose}>
      <div className="card dailymodal" onClick={(e) => e.stopPropagation()}>
        <button className="x" aria-label={t('close')} onClick={() => { SE.tap(); onClose(); }}>×</button>
        <DailyCard fresh onPlay={onPlay} />
      </div>
    </div>
  );
}
