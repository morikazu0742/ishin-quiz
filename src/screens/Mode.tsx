import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GearIcon, HelpIcon } from '../components/icons';
import { SE } from '../lib/sound';
import { DailyCard } from '../solo/Daily';
import { Shop } from './Shop';

interface Props {
  onLocal: () => void;
  onOnline: () => void;
  onSolo: () => void;
  onDaily: () => void;
  onAlbum: () => void;
  onHelp: () => void;
  onSettings: () => void;
}

export function Mode(p: Props) {
  const { t } = useTranslation();
  const [group, setGroup] = useState(false);
  return (
    <section id="title">
      <div className="tbar">
        <button className="ib" aria-label={t('title.help')} onClick={p.onHelp}><HelpIcon /></button>
        <button className="ib" aria-label={t('title.settings')} onClick={p.onSettings}><GearIcon /></button>
      </div>
      <Shop onFinal={p.onSolo} />
      <h1>{t('title.heading')}</h1>
      <p className="sub">{t('mode.sub')}</p>
      <div className="modes">
        <button className="mode solo" onClick={p.onSolo}>
          <b>{t('mode.solo')}</b>
          <small>{t('mode.soloDesc')}</small>
        </button>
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
      <DailyCard fresh onPlay={p.onDaily} />
    </section>
  );
}
