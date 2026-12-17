import { useTranslation } from 'react-i18next';
import { GearIcon, HelpIcon, Hero } from '../components/icons';
import type { Pack } from '../data/packs';
import { IAP_ENABLED } from '../lib/native';

const LENGTHS = [6, 10, 16];

interface Props {
  names: [string, string];
  onNames: (n: [string, string]) => void;
  packs: Pack[];
  sel: string;
  own: (p: Pack) => boolean;
  prices: Record<string, string>;
  onPack: (p: Pack) => void;
  showRestore: boolean;
  onRestore: () => void;
  len: number;
  onLen: (n: number) => void;
  onStart: () => void;
  onHelp: () => void;
  onSettings: () => void;
}

function PackTag({ p, owned, price }: { p: Pack; owned: boolean; price?: string }) {
  const { t } = useTranslation();
  if (owned) return p.lock === 'free' ? null : <span className="tag">{t('title.tagUnlocked')}</span>;
  if (p.lock === 'ad') return <span className="tag ad">{t('title.tagAd')}</span>;
  if (IAP_ENABLED) return <span className="tag paid">{price}</span>;
  return <span className="tag">{t('title.tagSoon')}</span>;
}

export function Title(p: Props) {
  const { t } = useTranslation();
  return (
    <section id="title">
      <div className="tbar">
        <button className="ib" id="toHelp" aria-label={t('title.help')} onClick={p.onHelp}><HelpIcon /></button>
        <button className="ib" id="toSet" aria-label={t('title.settings')} onClick={p.onSettings}><GearIcon /></button>
      </div>
      <Hero label={t('title.heroAlt')} />
      <h1>{t('title.heading')}</h1>
      <p className="sub">{t('title.sub')}</p>
      <div className="card">
        <div className="names">
          <label>{t('title.player1')}<input id="na" value={p.names[0]} maxLength={8} onChange={(e) => p.onNames([e.target.value, p.names[1]])} /></label>
          <label>{t('title.player2')}<input id="nb" value={p.names[1]} maxLength={8} onChange={(e) => p.onNames([p.names[0], e.target.value])} /></label>
        </div>
        <p className="lab">{t('title.packLabel')}</p>
        <div className="packs" id="packs">
          {p.packs.map((pk) => (
            <button key={pk.id} className="pk" aria-pressed={pk.id === p.sel} onClick={() => p.onPack(pk)}>
              <b>{t(`packs.${pk.id}.name`)}</b>
              <small>{t(`packs.${pk.id}.desc`)}</small>
              <PackTag p={pk} owned={p.own(pk)} price={p.prices[pk.id] ?? pk.price} />
            </button>
          ))}
        </div>
        <button className="sub2" id="restore" hidden={!p.showRestore} onClick={p.onRestore} style={{ margin: '-8px 0 8px', minHeight: 40, fontSize: 13 }}>{t('title.restore')}</button>
        <p className="lab">{t('title.lengthLabel')}</p>
        <div className="seg" id="len">
          {LENGTHS.map((n) => (
            <button key={n} aria-pressed={n === p.len} onClick={() => p.onLen(n)}>{t('title.length', { n })}</button>
          ))}
        </div>
        <button className="go" id="start" onClick={p.onStart}>{t('title.start')}</button>
        <ol className="how">
          {(t('title.how', { returnObjects: true }) as string[]).map((s) => <li key={s}>{s}</li>)}
        </ol>
      </div>
    </section>
  );
}
