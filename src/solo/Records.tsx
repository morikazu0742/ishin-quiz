import { useTranslation } from 'react-i18next';
import { SE } from '../lib/sound';
import { Avatar } from './Avatar';
import { ICONS } from './Bag';
import { BOOSTS, type Boost } from './bag';
import { CHARS, type CharId } from './chars';
import { Pixel } from './Pixel';

const KEY = 'ishinSoloScoreByChar';

export interface BestRecord {
  score: number;
  /** 時間2倍・スコア1.5倍を使って出した記録か */
  items?: Boost[];
}
export type Best = Partial<{ [c in CharId]: BestRecord }>;

export function loadBest(): Best {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<{ [c in CharId]: number | BestRecord }>;
    // 以前は点数だけを保存していた
    return Object.fromEntries(Object.entries(raw).map(([c, v]) => [c, typeof v === 'number' ? { score: v } : v]));
  } catch {
    return {};
  }
}

export function saveBest(best: Best): Best {
  localStorage.setItem(KEY, JSON.stringify(best));
  return best;
}

export function Records({ best, onClose }: { best: Best; onClose: () => void }) {
  const { t } = useTranslation('solo');
  const rows = CHARS.filter((c) => best[c]);
  return (
    <div id="modal" role="dialog" aria-modal="true" aria-labelledby="recT" onClick={onClose}>
      <div className="card records" onClick={(e) => e.stopPropagation()}>
        <h2 id="recT">{t('records.title')}</h2>
        {rows.length ? (
          <ul>
            {rows.map((c) => {
              const r = best[c]!;
              return (
                <li key={c}>
                  <Avatar id={c} size={36} />
                  <b>{t(`chars.${c}.name`)}</b>
                  <span className="items">
                    {r.items?.map((b) => <Pixel key={b} sprite={ICONS[b]} size={20} label={t(`bag.${b}`)} />)}
                  </span>
                  <em>{t('score', { n: r.score })}</em>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>{t('records.empty')}</p>
        )}
        <p className="legend">
          {BOOSTS.map((b) => <span key={b}><Pixel sprite={ICONS[b]} size={16} />{t(`bag.${b}`)}</span>)}
          {t('records.legend')}
        </p>
        <button className="go" autoFocus onClick={() => { SE.tap(); onClose(); }}>{t('records.close')}</button>
      </div>
    </div>
  );
}
