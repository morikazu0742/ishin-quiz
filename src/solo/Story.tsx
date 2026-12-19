import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import sketch from '../assets/haijima-sketch.png';
import duel from '../assets/yomi-duel.png';
import room from '../assets/room.png';
import roomFront from '../assets/room-front.png';
import { SE } from '../lib/sound';
import { Chibi, type Mood } from './Avatar';
import { CHAR_COLORS, FINAL, type CharId } from './chars';
import { DUEL_POSES, EPISODES, SKETCH_POSES, type Episode } from './episodes';

/** 店内での会話シーン。タップで1行ずつ進む */
export function Story({ char, part, onDone }: { char: CharId; part: 'intro' | 'truth'; onDone: () => void }) {
  const { t } = useTranslation('solo');
  const ep = t(`episodes.${char}`, { returnObjects: true }) as Episode;
  const lines = ep[part];
  const [k, setK] = useState(0);
  const [who, text] = lines[k];
  const name = t(`chars.${char}.name`);

  const next = () => {
    SE.tap();
    if (k + 1 < lines.length) setK(k + 1);
    else onDone();
  };

  const guestTalks = who === 'guest' || who === 'confess';
  const guestMood: Mood = who === 'confess' ? 'hit' : part === 'intro' && k === 1 ? 'wave' : 'idle';
  // 独白（相談者が帰ったあと）ではヨミひとりにする
  const alone = part === 'truth' && lines.slice(0, k + 1).some(([w]) => w === 'narr');

  return (
    <section id="story" onClick={next}>
      <div className="stage">
        <img src={room} alt="" />
        <div className={`actor y${who === 'yomi' ? ' talk' : ''}`}>
          {char === FINAL
            ? <span className="duel" style={{ '--sheet': `url(${duel})`, '--x': `${(DUEL_POSES[part][k] ?? 0) * 25}%` } as CSSProperties} />
            : <Chibi id="yomi" />}
        </div>
        {!alone && (
          <div className={`actor g${guestTalks ? ' talk' : ''}`}>
            {char === FINAL
              ? <span className="duel" style={{ '--sheet': `url(${sketch})`, '--x': `${(SKETCH_POSES[part][k] ?? 0) * 25}%` } as CSSProperties} />
              : <Chibi id={char} mood={guestMood} />}
          </div>
        )}
        <img className="front" src={roomFront} alt="" />
        {k === 0 && part === 'intro' && (
          <p className="file">
            <small>{t('story.file', { n: EPISODES.indexOf(char) + 1 })}</small>
            {ep.title}
          </p>
        )}
      </div>
      <div className={`box ${who}`} style={guestTalks ? { borderColor: CHAR_COLORS[char] } : undefined} aria-live="polite">
        {who !== 'narr' && <b className="name" style={guestTalks ? { background: CHAR_COLORS[char] } : undefined}>{who === 'yomi' ? t('story.yomi') : name}</b>}
        <p key={k}>{who === 'confess' ? `「${text}」` : text}</p>
        <small>{t('story.next')} ▼</small>
      </div>
      <button className="skip" onClick={(e) => { e.stopPropagation(); SE.tap(); onDone(); }}>{t('story.skip')}</button>
    </section>
  );
}
