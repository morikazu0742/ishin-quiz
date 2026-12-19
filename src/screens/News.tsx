import { useTranslation } from 'react-i18next';
import { SE } from '../lib/sound';
import { MAIL } from './Settings';

/** 店先の手紙から開くお知らせ。中身は文言ファイルの news.items */
export function News({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const items = t('news.items', { returnObjects: true }) as string[];
  return (
    <div id="modal" role="dialog" aria-modal="true" aria-labelledby="newsT" onClick={onClose}>
      <div className="card news" onClick={(e) => e.stopPropagation()}>
        <h2 id="newsT">{t('news.title')}</h2>
        <ul>{items.map((s) => <li key={s}>{s}</li>)}</ul>
        <a className="contact" href={`mailto:${MAIL}?subject=${encodeURIComponent(t('settings.mailSubject'))}`}>{t('news.contact')}</a>
        <button className="go" autoFocus onClick={() => { SE.tap(); onClose(); }}>{t('news.close')}</button>
      </div>
    </div>
  );
}
