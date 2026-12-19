import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** 店先に重なる縦長のカード。中身だけスクロールし、閉じるボタンは下に固定 */
export function Sheet({ id, title, onClose, children }: { id: string; title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div id="modal" role="dialog" aria-modal="true" aria-labelledby={`${id}T`} onClick={onClose}>
      <div className="card sheet" id={id} onClick={(e) => e.stopPropagation()}>
        <h2 id={`${id}T`}>{title}</h2>
        <div className="body">{children}</div>
        <button className="go" autoFocus onClick={onClose}>{t('news.close')}</button>
      </div>
    </div>
  );
}
