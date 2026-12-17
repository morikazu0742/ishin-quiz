import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import type { Theme } from '../lib/storage';

const THEMES: [Theme, string][] = [['auto', 'settings.themeAuto'], ['light', 'settings.themeLight'], ['dark', 'settings.themeDark']];
const MAIL = 'morifantasy.lab@gmail.com';

interface Props {
  muted: boolean;
  onToggleSound: () => void;
  theme: Theme;
  onTheme: (t: Theme) => void;
  version: string;
  onHelp: () => void;
  onBack: () => void;
}

export function Settings(p: Props) {
  const { t, i18n } = useTranslation();
  return (
    <section id="set">
      <div className="ph">
        <button className="ib" id="setBack" aria-label={t('settings.back')} onClick={p.onBack}><BackIcon /></button>
        <h2>{t('settings.title')}</h2>
      </div>
      <div className="card rows">
        <div className="row">
          <div><b>{t('settings.sound')}</b><small>{t('settings.soundDesc')}</small></div>
          <button className="sw" id="snd" role="switch" aria-checked={!p.muted} aria-label={t('settings.sound')} onClick={p.onToggleSound} />
        </div>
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
      <p className="ver" id="ver">{t('settings.version', { v: p.version })}</p>
    </section>
  );
}
