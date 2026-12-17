import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { renderSVG } from 'uqr';
import { COLORS } from '../lib/game';
import { NATIVE, showAd } from '../lib/native';
import { SE } from '../lib/sound';
import {
  MAX_PLAYERS, bestPair, joinUrl, majority, nextQuestion, reveal, scored, standings, startGame, submitPick, useRoom,
  type Pick, type Player, type Room,
} from './room';

const STORE_URL = 'https://play.google.com/store/apps/details?id=com.kazumamori.ishinquiz';

interface Props {
  code: string;
  onExit: () => void;
}

export function RoomView({ code, onExit }: Props) {
  const { t } = useTranslation();
  const { uid, room, players, picks } = useRoom(code);
  const exit = () => { SE.tap(); onExit(); };

  if (room === undefined || !uid) return <p className="wait">{t('online.busy')}</p>;
  if (room === null) return <Notice text={t('online.gone')} onExit={exit} />;
  if (players.length && !players.some((p) => p.id === uid)) return <Notice text={t('online.notMember')} onExit={exit} />;

  const host = room.host === uid;
  if (room.phase === 'lobby') return <Lobby code={code} room={room} host={host} uid={uid} players={players} onExit={exit} />;
  if (room.phase === 'done') return <Final room={room} uid={uid} players={players} onExit={exit} />;
  return <Round code={code} room={room} host={host} uid={uid} players={players} picks={picks} />;
}

function Notice({ text, onExit }: { text: string; onExit: () => void }) {
  const { t } = useTranslation();
  return (
    <section className="center" style={{ paddingTop: '10vh' }}>
      <p className="msg">{text}</p>
      {!NATIVE && (
        <div className="card store">
          <b>{t('online.storeTitle')}</b>
          <p className="desc">{t('online.storeDesc')}</p>
          <a className="go" href={STORE_URL} target="_blank" rel="noopener">{t('online.storeLink')}</a>
        </div>
      )}
      <button className="go" onClick={onExit}>{t('online.exit')}</button>
    </section>
  );
}

function PlayerList({ players, uid, host }: { players: Player[]; uid: string; host?: string }) {
  const { t } = useTranslation();
  return (
    <ul className="plist">
      {players.map((p) => (
        <li key={p.id}>
          {p.name}
          {p.id === uid && <small>{t('online.you')}</small>}
          {p.id === host && <small>{t('online.host')}</small>}
        </li>
      ))}
    </ul>
  );
}

interface LobbyProps { code: string; room: Room; host: boolean; uid: string; players: Player[]; onExit: () => void }

function Lobby({ code, room, host, uid, players, onExit }: LobbyProps) {
  const { t } = useTranslation();
  const url = joinUrl(code);
  const qr = useMemo(() => `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(url, { border: 1 }))}`, [url]);
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [adError, setAdError] = useState('');
  const known = useRef(players.length);

  useEffect(() => {
    if (players.length > known.current) SE.pass();
    known.current = players.length;
  }, [players.length]);

  const share = async () => {
    SE.tap();
    if (navigator.share) {
      await navigator.share({ title: t('meta.title'), url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  };

  // アプリの幹事だけ、毎回のゲーム開始前にリワード広告。ブラウザと参加者には出さない
  const start = async () => {
    SE.tap();
    setStarting(true);
    setAdError('');
    if (NATIVE) {
      try {
        await showAd();
      } catch (e) {
        // 読み込み失敗（在庫なし・オフライン）でゲームを止めないよう、途中で閉じたときだけ止める
        if ((e as Error)?.message === 'dismissed') {
          setAdError(t('online.adDismissed'));
          setStarting(false);
          return;
        }
        console.warn('ad', e);
      }
    }
    SE.start();
    await startGame(code, players).catch(() => setStarting(false));
  };

  return (
    <section id="online" className="center">
      <p className="lbl">{t('online.code')}</p>
      <p className="roomcode">{code}</p>
      <p className="lbl">{t(room.rule === 'sync' ? 'online.ruleSync' : 'online.ruleStar')}</p>
      <div className="card">
        <img className="qr" src={qr} alt={url} />
        <p className="desc">{t('online.scan')}</p>
        <button className="sub2" onClick={() => void share()}>{copied ? t('online.copied') : t('online.share')}</button>
      </div>
      <div className="card" style={{ textAlign: 'left' }}>
        <p className="lab">{t('online.players', { n: players.length, max: MAX_PLAYERS })}</p>
        <PlayerList players={players} uid={uid} />
        {host ? (
          <>
            {adError && <p className="err" role="alert">{adError}</p>}
            <button className="go" disabled={players.length < 2 || starting} onClick={() => void start()}>
              {starting && NATIVE ? t('modal.adLoading') : t('online.start')}
            </button>
            {(players.length < 2 || NATIVE) && <p className="wait">{t(players.length < 2 ? 'online.needTwo' : 'online.adNote')}</p>}
          </>
        ) : <p className="wait">{t('online.waitHost')}</p>}
      </div>
      <button className="quit" onClick={onExit}>{t('online.leave')}</button>
    </section>
  );
}

interface RoundProps { code: string; room: Room; host: boolean; uid: string; players: Player[]; picks: Pick[] }

function Round({ code, room, host, uid, players, picks }: RoundProps) {
  const { t, i18n } = useTranslation();
  const { i, qs, star, rule } = room;
  const { q, o } = qs[i];
  const sync = rule === 'sync';
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '';
  const list = (ids: string[]) => new Intl.ListFormat(i18n.language).format(ids.map(nameOf));
  const isStar = !sync && uid === star;
  const now = picks.filter((p) => p.i === i);
  const votes = room.phase === 'reveal' ? room.reveals[i] : undefined;
  const [chosen, setChosen] = useState<number | null>(null);
  const mine = votes?.[uid] ?? chosen;
  const answered = chosen !== null || now.some((p) => p.uid === uid);
  const starPicked = now.some((p) => p.uid === star);
  const canReveal = sync ? now.length >= 2 : starPicked;

  useEffect(() => { setChosen(null); }, [i]);

  const revealing = useRef(-1);
  const doReveal = () => {
    if (revealing.current === i) return;
    revealing.current = i;
    void reveal(code, i, now.map((p) => p.uid)).catch(() => { revealing.current = -1; });
  };
  useEffect(() => {
    if (host && room.phase === 'play' && canReveal && now.length >= players.length) doReveal();
  });

  const top = votes ? (sync ? majority(votes) : [votes[star]]) : [];
  const hit = votes ? scored(room, i, uid) : false;
  const winners = votes ? Object.keys(votes).filter((id) => scored(room, i, id)) : [];

  const played = useRef(-1);
  useEffect(() => {
    if (!votes || played.current === i) return;
    played.current = i;
    if (isStar) SE.fan(winners.length ? 80 : 20);
    else if (hit) SE.ok();
    else SE.ng();
  });

  const pick = (k: number) => {
    if (answered || room.phase !== 'play') return;
    SE.tap();
    setChosen(k);
    void submitPick(code, i, uid, k).catch(() => setChosen(null));
  };

  const optStyle = (k: number): { className?: string; style?: CSSProperties } => {
    if (votes) {
      if (top.includes(k)) return { className: 'pick', style: { background: COLORS[0] } };
      if (k === mine) return { className: 'mine' };
      return { className: 'dim' };
    }
    if (mine === null) return {};
    return k === mine ? { className: 'pick', style: { background: COLORS[1] } } : { className: 'dim' };
  };
  const chooserCount = (k: number) => (votes ? Object.values(votes).filter((v) => v === k).length : 0);

  const verdict = sync
    ? t(!top.length ? 'online.syncNone' : hit ? 'online.syncHit' : 'online.syncMiss')
    : t(hit ? 'online.you_hit' : 'online.you_miss');

  return (
    <section id="play">
      <div className="bar">
        <span>{t('play.qno', { n: i + 1, total: qs.length })}</span>
        <div className="dots">{qs.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
        <span className="lab" style={{ margin: 0 }}>{code}</span>
      </div>
      <div className="card">
        <span className="who" style={{ background: COLORS[isStar ? 1 : 0] }}>
          {sync ? t('online.ruleSync') : isStar ? t('online.youStar') : t('online.star', { name: nameOf(star) })}
        </span>
        <h2 className="q">{q}</h2>
        {!votes && (
          <p className="hint">
            {sync ? t('online.hintSync') : isStar ? t('online.hintStar') : t('online.hintGuess', { name: nameOf(star) })}
          </p>
        )}
        <div className="opts" key={i}>
          {o.map((text, k) => (
            <button key={k} {...optStyle(k)} onClick={() => pick(k)}>
              {text}
              {sync && votes && chooserCount(k) > 0 && <small className="cnt">{t('online.syncCount', { n: chooserCount(k) })}</small>}
            </button>
          ))}
        </div>

        {!votes ? (
          <>
            <p className="wait">
              {answered ? `${t('online.picked')}　` : ''}
              {sync || starPicked ? t('online.progress', { n: now.length, total: players.length }) : t('online.starThinking')}
            </p>
            {host && (
              <button className="go" style={{ marginTop: 14 }} disabled={!canReveal} onClick={() => { SE.tap(); doReveal(); }}>
                {t('online.reveal')}
              </button>
            )}
          </>
        ) : (
          <div style={{ marginTop: 16 }}>
            {!isStar && mine !== null && (
              <p style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px', color: hit ? COLORS[0] : COLORS[1] }}>{verdict}</p>
            )}
            <p className="hint">
              {!sync && <>{t('online.starAnswer', { name: nameOf(star) })}<b>{o[votes[star]]}</b><br /></>}
              {winners.length ? t(sync ? 'online.syncWinners' : 'online.hitters', { names: list(winners) }) : sync ? '' : t('online.nobody')}
            </p>
            {host ? (
              <button className="go" onClick={() => { SE.tap(); void nextQuestion(code, room); }}>
                {t(i + 1 < qs.length ? 'play.next' : 'play.seeResult')}
              </button>
            ) : <p className="wait">{t('online.waitNext')}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

function Final({ room, uid, players, onExit }: { room: Room; uid: string; players: Player[]; onExit: () => void }) {
  const { t } = useTranslation();
  const rows = standings(room, players);
  const read = rows.filter((r) => r.asked).sort((a, b) => b.read / b.asked - a.read / a.asked);
  const pair = bestPair(room, players);

  useEffect(() => { SE.fan(80); }, []);

  let place = 0;
  return (
    <section id="res">
      <h2 style={{ fontSize: 30, margin: '8px 0 16px' }}>{t('online.resultTitle')}</h2>
      <ol className="rank">
        {rows.map((r, k) => {
          if (k === 0 || r.hits !== rows[k - 1].hits) place = k + 1;
          return (
            <li key={r.player.id} className={r.player.id === uid ? 'me' : ''}>
              <i>{place}</i><span>{r.player.name}</span>
              <small>{t(room.rule === 'sync' ? 'online.rankSync' : 'online.rank', { n: r.hits })}</small>
            </li>
          );
        })}
      </ol>
      {pair && (
        <>
          <p className="lbl">{t('online.bestPair')}</p>
          <ul className="rank">
            <li><span>{t('online.pairRow', { a: pair[0].name, b: pair[1].name })}</span><small>{t('online.pairCount', { n: pair[2] })}</small></li>
          </ul>
        </>
      )}
      {read.length > 0 && (
        <>
          <p className="lbl">{t('online.syncTitle')}</p>
          <ul className="rank">
            {read.map((r) => (
              <li key={r.player.id}>
                <span>{r.player.name}</span>
                <b>{`${Math.round((r.read / r.asked) * 100)}%`}</b>
                <small>{t('online.syncRow', { read: r.read, asked: r.asked })}</small>
              </li>
            ))}
          </ul>
        </>
      )}
      {!NATIVE && (
        <div className="card store">
          <b>{t('online.storeTitle')}</b>
          <p className="desc">{t('online.storeDesc')}</p>
          <a className="go" href={STORE_URL} target="_blank" rel="noopener">{t('online.storeLink')}</a>
        </div>
      )}
      <button className="go" onClick={onExit}>{t('online.exit')}</button>
    </section>
  );
}
