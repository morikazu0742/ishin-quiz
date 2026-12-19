import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import { SE } from '../lib/sound';
import type { SoundPrefs, Theme } from '../lib/storage';

const THEMES: [Theme, string][] = [['auto', 'settings.themeAuto'], ['light', 'settings.themeLight'], ['dark', 'settings.themeDark']];
export const MAIL = 'morifantasy.lab@gmail.com';

interface Props {
  sound: SoundPrefs;
  onSound: (s: SoundPrefs) => void;
  theme: Theme;
  onTheme: (t: Theme) => void;
  version: string;
  onHelp: () => void;
  onBack: () => void;
}

const CHANNELS = [
  ['bgm', 'bgmVol', 'settings.bgm', 'settings.bgmDesc'],
  ['se', 'seVol', 'settings.sound', 'settings.soundDesc'],
] as const;

export function Settings(p: Props) {
  const { t, i18n } = useTranslation();
  const set = (patch: Partial<SoundPrefs>) => p.onSound({ ...p.sound, ...patch });
  return (
    <section id="set">
      <div className="ph">
        <button className="ib" id="setBack" aria-label={t('settings.back')} onClick={p.onBack}><BackIcon /></button>
        <h2>{t('settings.title')}</h2>
      </div>
      <div className="card rows">
        {CHANNELS.map(([on, vol, name, desc]) => (
          <div className="row snd" key={on}>
            <div><b>{t(name)}</b><small>{t(desc)}</small></div>
            <button className="sw" id={on} role="switch" aria-checked={p.sound[on]} aria-label={t(name)} onClick={() => { set({ [on]: !p.sound[on] }); SE.tap(); }} />
            <input
              type="range" min={0} max={1} step={0.05} value={p.sound[vol]} disabled={!p.sound[on]}
              aria-label={t('settings.volume', { name: t(name) })}
              onChange={(e) => set({ [vol]: Number(e.target.value) })}
              onPointerUp={on === 'se' ? () => SE.tap() : undefined}
            />
          </div>
        ))}
        <div className="row">
          <div><b>{t('settings.theme')}</b></div>
          <div className="seg" id="theme">
            {THEMES.map(([theme, key]) => (
              <button key={theme} aria-pressed={theme === p.theme} onClick={() => p.onTheme(theme)}>{t(key)}</button>
            ))}
          </div>
        </div>
        <button className="row" id="setHelp" onClick={p.onHelp}><div><b>{t('settings.help')}</b></div></button>
      </div>
      <div className="card rows" style={{ marginTop: 14 }}>
        <a className="row" href={`https://morikazu0742.github.io/ishin-quiz/privacy.html#${i18n.language}`} target="_blank" rel="noopener"><div><b>{t('settings.privacy')}</b></div></a>
        <a className="row" href={`mailto:${MAIL}?subject=${encodeURIComponent(t('settings.mailSubject'))}`}><div><b>{t('settings.contact')}</b><small>{MAIL}</small></div></a>
      </div>
      <div className="card rows" style={{ marginTop: 14 }}>
        <div className="row"><div><b>{t('settings.music')}</b><small>{t('settings.credit')}</small><small>{t('settings.noCopy')}</small></div></div>
      </div>
      <p className="ver" id="ver">{t('settings.version', { v: p.version })}</p>
    </section>
  );
}
