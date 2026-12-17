import { useTranslation } from 'react-i18next';

const STORE_URL = 'https://play.google.com/store/apps/details?id=com.kazumamori.ishinquiz';

export function StoreCard({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <div className="card store">
      <b>{title}</b>
      <p className="desc">{t('online.storeDesc')}</p>
      <a className="go" href={STORE_URL} target="_blank" rel="noopener">{t('online.storeLink')}</a>
    </div>
  );
}
