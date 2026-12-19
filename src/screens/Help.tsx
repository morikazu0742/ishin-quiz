import { Sheet } from '../components/Sheet';
import { useTranslation } from 'react-i18next';
import { GROUP_PLAY } from '../lib/features';

/** 店先の看板から開く遊び方 */
export function Help({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const list = (key: string) => t(key, { returnObjects: true }) as string[];
  return (
    <Sheet id="help" title={t('help.title')} onClose={onClose}>
      {GROUP_PLAY && (
        <>
          <div className="card">
            <h3>{t('help.flowTitle')}</h3>
            <ol>{list('help.flow').map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
          <div className="card">
            <h3>{t('help.onlineTitle')}</h3>
            <ol>{list('help.online').map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
        </>
      )}
      <div className="card">
        <h3>{t('help.soloTitle')}</h3>
        <ol>{list('help.solo').map((s) => <li key={s}>{s}</li>)}</ol>
      </div>
      {GROUP_PLAY && <div className="card">
        <h3>{t('help.packsTitle')}</h3>
        <ul>
          {(t('help.packs', { returnObjects: true }) as [string, string][]).map(([name, text]) => (
            <li key={name}><b>{name}</b>{text}</li>
          ))}
        </ul>
      </div>}
      {GROUP_PLAY && <div className="card">
        <h3>{t('help.tipsTitle')}</h3>
        <ul>{list('help.tips').map((s) => <li key={s}>{s}</li>)}</ul>
      </div>}
    </Sheet>
  );
}
