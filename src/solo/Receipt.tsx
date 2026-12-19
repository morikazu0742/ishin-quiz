import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SE } from '../lib/sound';
import { ScoreRoll } from './ScoreRoll';

const ROW_MS = 260;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 相談料明細書。明細が1行ずつ出て、合計がじゃらじゃら回って止まり、最後にランクのハンコをドンと押す */
export function Receipt({ rows, total, boosted, rank, onDone }: {
  rows: [string, number][];
  total: number;
  boosted: boolean;
  rank: 9 | 5 | 0 | null;
  onDone: () => void;
}) {
  const { t } = useTranslation('solo');
  const [summing, setSumming] = useState(reduced);
  const [stamped, setStamped] = useState(false);

  useEffect(() => {
    if (summing) return;
    const id = setTimeout(() => setSumming(true), ROW_MS * (rows.length + 1));
    return () => clearTimeout(id);
  }, [summing, rows.length]);

  return (
    <div className="receipt">
      <h2>{t('bill.title')}</h2>
      <dl>
        {rows.map(([label, n], k) => (
          <div key={k} style={{ animationDelay: `${(k * ROW_MS) / 1000}s` }}>
            <dt>{label}</dt>
            <dd>{t('score', { n: n.toLocaleString() })}</dd>
          </div>
        ))}
      </dl>
      {boosted && <p className="boosted">{t('bill.boosted')}</p>}
      <div className="total">
        <span>{t('bill.total')}</span>
        {summing && (
          <ScoreRoll
            value={total}
            unit={t('unit')}
            onDone={() => {
              if (rank !== null) SE.don();
              setStamped(true);
              onDone();
            }}
          />
        )}
      </div>
      {rank !== null && stamped && <b className="stamp rank" data-rank={rank}>{t(`rank.${rank}`)}</b>}
    </div>
  );
}
