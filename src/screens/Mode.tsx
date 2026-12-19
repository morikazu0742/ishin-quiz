import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GROUP_PLAY } from '../lib/features';
import { SE } from '../lib/sound';
import { Inside } from './Inside';
import { News } from './News';
import { Shop } from './Shop';

interface Props {
  onLocal: () => void;
  onOnline: () => void;
  onSolo: () => void;
  onDaily: () => void;
  onAlbum: () => void;
  onHelp: () => void;
  onSettings: () => void;
  news: boolean;
  onNews: (open: boolean) => void;
}

export function Mode(p: Props) {
  const { t } = useTranslation();
  const [group, setGroup] = useState(false);
  const { onSolo } = p;
  const [inside, setInside] = useState(false);
  const entered = useCallback(() => setInside(true), []);
  const done = useCallback(() => onSolo(), [onSolo]);
  return (
    <section id="front">
      <div className="masthead">
        <h1>{t('title.heading')}</h1>
        <p className="sub">{t('mode.sub')}</p>
      </div>
      <Shop onEntered={entered} onDaily={p.onDaily} onFinal={p.onSolo} onHelp={p.onHelp} onSettings={p.onSettings} onNews={() => p.onNews(true)} />
      <div className="street">
        {GROUP_PLAY && (
          <div className="modes">
            <button className="mode group" aria-expanded={group} onClick={() => { SE.tap(); setGroup(!group); }}>
              <b>{t('mode.group')}</b>
              <small>{t('mode.groupDesc')}</small>
            </button>
            {group && (
              <div className="submodes">
                <button className="mode" onClick={p.onLocal}>
                  <b>{t('mode.local')}</b>
                  <small>{t('mode.localDesc')}</small>
                </button>
                <button className="mode on" onClick={p.onOnline}>
                  <b>{t('mode.online')}</b>
                  <small>{t('mode.onlineDesc')}</small>
                </button>
                <button className="mode album" onClick={p.onAlbum}>
                  <b>{`🎴 ${t('mode.album')}`}</b>
                  <small>{t('mode.albumDesc')}</small>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {inside && <Inside onDone={done} />}
      {p.news && <News onClose={() => p.onNews(false)} />}
    </section>
  );
}
