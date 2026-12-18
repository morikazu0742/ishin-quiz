import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import { SE } from '../lib/sound';
import { Avatar, Chibi } from './Avatar';
import { CHARS, CHAR_COLORS, type CharId } from './chars';
import { Pixel } from './Pixel';
import { ITEM_SPRITES } from './sprites';
import { TRADE_COST, loadCollection, owned, trade, treasuresOf, type Treasure } from './treasure';

export function Zukan({ initial, fresh, onBack }: { initial: CharId; fresh?: string; onBack: () => void }) {
  const { t } = useTranslation('solo');
  const [char, setChar] = useState(initial);
  const [col, setCol] = useState(loadCollection);
  const [justGot, setJustGot] = useState(fresh);
  const [picked, setPicked] = useState<Treasure>();
  const items = treasuresOf(char);
  const got = owned(col, char);
  const name = t(`chars.${char}.name`);

  const doTrade = (it: Treasure) => {
    SE.unlock();
    setCol(trade(col, it));
    setJustGot(it.id);
    setPicked(it);
  };

  const pickedHave = !!picked && !!col.have[picked.id];
  const memo = !picked ? t('memoHint', { name }) : pickedHave ? t(`memos.${picked.id}`) : t('memoLocked');

  return (
    <section id="zukan">
      <div className="ph">
        <button className="ib" aria-label={t('back')} onClick={() => { SE.tap(); onBack(); }}><BackIcon /></button>
        <h2>{t('zukan')}</h2>
        <span className="shards">◆ {t('shards', { n: col.shards })}</span>
      </div>
      <div className="tabs" role="tablist">
        {CHARS.map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={c === char}
            style={c === char ? { borderColor: CHAR_COLORS[c] } : undefined}
            onClick={() => { SE.tap(); setChar(c); setPicked(undefined); }}
          >
            <Avatar id={c} size={40} />
            <small>{owned(col, c)}/{treasuresOf(c).length}</small>
          </button>
        ))}
      </div>
      <div className="card">
        <div className="talk">
          <Chibi key={`${char}-${picked?.id}`} id={char} label={name} mood={pickedHave ? 'hit' : 'wave'} />
          <p key={picked?.id ?? char} className="bubble side" style={{ borderColor: CHAR_COLORS[char] }} aria-live="polite">{memo}</p>
        </div>
        <div className="shelf">
          {items.map((it) => {
            const have = !!col.have[it.id];
            const cost = TRADE_COST[it.rarity];
            return (
              <div key={it.id} className={`cell r${it.rarity}${have ? '' : ' none'}${it.id === justGot ? ' fresh' : ''}${it === picked ? ' on' : ''}`}>
                <button className="pick" aria-pressed={it === picked} onClick={() => { SE.tap(); setPicked(it); }}>
                  <i className="stars">{'★'.repeat(it.rarity)}</i>
                  <Pixel sprite={ITEM_SPRITES[it.id]} size={56} box={16} silhouette={!have} />
                  <b>{have ? t(`items.${it.id}`) : t('unknown')}</b>
                </button>
                {!have && (
                  <button className="trade" disabled={col.shards < cost} onClick={() => doTrade(it)}>
                    {t('trade', { n: cost })}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {got === items.length ? (
          <div className="secret" style={{ borderColor: CHAR_COLORS[char] }}>
            <b>{t('secretTitle', { name })}</b>
            <p>{t(`secrets.${char}`)}</p>
          </div>
        ) : (
          <p className="locked">🔒 {t('secretLocked', { n: items.length - got, name })}</p>
        )}
        <p className="help">{t('shardHelp')}</p>
      </div>
    </section>
  );
}
