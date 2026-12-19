import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LEDGER, SIGNBOARD } from '../components/shopIcons';
import { GROUP_PLAY } from '../lib/features';
import { SE } from '../lib/sound';
import { Pixel } from '../solo/Pixel';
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
  const [entering, setEntering] = useState(false);
  const { onSolo } = p;
  const entered = useCallback(() => onSolo(), [onSolo]);
  return (
    <section id="title">
      <div className="tbar">
        <button className="shopicon" onClick={p.onHelp}>
          <Pixel sprite={LEDGER} size={34} />
          <small>{t('title.help')}</small>
        </button>
        <button className="shopicon" onClick={p.onSettings}>
          <Pixel sprite={SIGNBOARD} size={34} />
          <small>{t('title.settings')}</small>
        </button>
      </div>
      <Shop entering={entering} onEntered={entered} onDaily={p.onDaily} onFinal={p.onSolo} />
      <h1>{t('title.heading')}</h1>
      <p className="sub">{t('mode.sub')}</p>
      <div className="modes">
        <button className="mode solo enter" disabled={entering} onClick={() => { SE.tap(); setEntering(true); }}>
          <b>{t('mode.enterShop')}</b>
          <small>{t('mode.enterDesc')}</small>
        </button>
        {GROUP_PLAY && (
          <button className="mode group" aria-expanded={group} onClick={() => { SE.tap(); setGroup(!group); }}>
            <b>{t('mode.group')}</b>
            <small>{t('mode.groupDesc')}</small>
          </button>
        )}
        {GROUP_PLAY && group && (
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
    </section>
  );
}
