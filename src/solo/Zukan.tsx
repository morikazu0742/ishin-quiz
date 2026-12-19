import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import { renderZukanImage, SHARE_URL } from '../cards/shareImage';
import { shareImage } from '../lib/share';
import { SE } from '../lib/sound';
import { Avatar, Chibi } from './Avatar';
import { CHARS, CHAR_COLORS, FINAL, type CharId } from './chars';
import { finalMet } from './final';
import { Seal } from './Seal';
import { hasEpisode } from './episodes';
import { Pixel } from './Pixel';
import { ITEM_SPRITES } from './sprites';
import { TREASURES, TRADE_COST, loadCollection, owned, trade, treasuresOf, type Collection, type Treasure } from './treasure';

function ShareZukan({ char, col }: { char: CharId; col: Collection }) {
  const { t, i18n } = useTranslation('solo');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const share = async () => {
    SE.tap();
    setBusy(true);
    setFailed(false);
    const name = t(`chars.${char}.name`);
    const items = treasuresOf(char);
    const got = owned(col, char);
    const complete = got === items.length;
    try {
      const canvas = await renderZukanImage({
        title: t('ui:meta.title'),
        label: t('zukan'),
        name,
        color: CHAR_COLORS[char],
        charRow: CHARS.indexOf(char),
        items: items.map((it) => ({ sprite: ITEM_SPRITES[it.id], rarity: it.rarity, have: !!col.have[it.id] })),
        count: `${got}/${items.length}`,
        complete: complete ? t('zshare.complete') : undefined,
        allLabel: t('zshare.all'),
        all: owned(col),
        allTotal: TREASURES.length,
        footer: t('cards:share.footer'),
        lang: i18n.language,
      });
      const text = t(complete ? 'zshare.textComplete' : 'zshare.text', { name, n: got, total: items.length, all: owned(col), allTotal: TREASURES.length, url: SHARE_URL });
      await shareImage(canvas, text);
    } catch (e) {
      console.warn('share', e);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button className="sharebtn" onClick={share} disabled={busy}>
        <i>📤</i>{t(busy ? 'zshare.busy' : 'zshare.btn', { name: t(`chars.${char}.name`) })}
      </button>
      {failed && <p className="sharefail">{t('zshare.failed')}</p>}
    </>
  );
}

export function Zukan({ initial, fresh, onBack }: { initial: CharId; fresh?: string; onBack: () => void }) {
  const { t } = useTranslation('solo');
  const [char, setChar] = useState(initial);
  const [col, setCol] = useState(loadCollection);
  const [justGot, setJustGot] = useState(fresh);
  const [picked, setPicked] = useState<Treasure>();
  const items = treasuresOf(char);
  const got = owned(col, char);
  const name = t(`chars.${char}.name`);
  // 灰島は店先で出会うまで、選択画面と同じく影のまま伏せておく
  const sealed = (c: CharId) => c === FINAL && !finalMet();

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
            {sealed(c) ? <Seal id={c} size={40} sealed breaking={false} /> : <Avatar id={c} size={40} />}
            <small>{sealed(c) ? '？' : `${owned(col, c)}/${treasuresOf(c).length}`}</small>
          </button>
        ))}
      </div>
      {sealed(char) ? (
        <div className="card sealedpage">
          <Seal id={char} size={96} sealed breaking={false} />
          <b>{t('final.sealed')}</b>
          <p>{t('final.hint')}</p>
        </div>
      ) : (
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
            {hasEpisode(char) && (
              <p className="note"><b>{t('story.noteTitle')}</b>{t(`episodes.${char}.note`)}</p>
            )}
          </div>
        ) : (
          <p className="locked">🔒 {t('secretLocked', { n: items.length - got, name })}</p>
        )}
        <ShareZukan char={char} col={col} />
        <p className="help">{t('shardHelp')}</p>
      </div>
      )}
    </section>
  );
}
