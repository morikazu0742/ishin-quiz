import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { renderSVG } from 'uqr';
import { CardReward } from '../cards/CardReward';
import { COLORS } from '../lib/game';
import { NATIVE, showAd } from '../lib/native';
import { StoreCard } from './StoreCard';
import { SE } from '../lib/sound';
import {
  NAME_KEY, bestPair, joinUrl, majority, maxPlayers, nextQuestion, reveal, scored, standings, startGame, submitPick, useRoom,
  type Player, type Room,
} from './room';

interface Props {
  code: string;
  onExit: () => void;
}

export function RoomView({ code, onExit }: Props) {
  const { t } = useTranslation();
  const { uid, room, players, answered, joined } = useRoom(code);
  // 配信画面に知らない人のニックネームが映らないよう、配信モードは名前を隠して始める
  const [showNames, setShowNames] = useState<boolean>();
  const exit = () => { SE.tap(); onExit(); };

  if (room === undefined || !uid) return <p className="wait">{t('online.busy')}</p>;
  if (room === null) return <Notice text={t('online.gone')} onExit={exit} />;
  if (joined === false) return <Notice text={t('online.notMember')} onExit={exit} />;

  const host = room.host === uid;
  const stream = room.rule === 'stream';
  const names = { shown: !stream || !host || !!showNames, toggle: () => { SE.tap(); setShowNames(!showNames); } };
  // 幹事がまとめて書く一覧には、入った直後の自分がまだ載っていないことがある
  const all = players.some((p) => p.id === uid) || !joined ? players : [...players, { id: uid, name: localName() }];

  if (room.phase === 'lobby') return <Lobby code={code} room={room} host={host} uid={uid} players={all} names={names} onExit={exit} />;
  if (room.phase === 'done') return <Final room={room} host={host} uid={uid} players={all} names={names} onExit={exit} />;
  return <Round code={code} room={room} host={host} uid={uid} players={all} answered={answered} />;
}

interface Names { shown: boolean; toggle: () => void }

const localName = () => localStorage.getItem(NAME_KEY) ?? '';

function NamesToggle({ names }: { names: Names }) {
  const { t } = useTranslation();
  return <button className="sub2" onClick={names.toggle}>{t(names.shown ? 'online.hideNames' : 'online.showNames')}</button>;
}

function Notice({ text, onExit }: { text: string; onExit: () => void }) {
  const { t } = useTranslation();
  return (
    <section className="center" style={{ paddingTop: '10vh' }}>
      <p className="msg">{text}</p>
      {!NATIVE && <StoreCard title={t('online.storeTitle')} />}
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

function useQr(url: string) {
  return useMemo(() => `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(url, { border: 1 }))}`, [url]);
}

/** 配信中に来たリスナーが途中から入れるよう、コードとQRを出し続ける */
function JoinStrip({ code }: { code: string }) {
  const { t } = useTranslation();
  const qr = useQr(joinUrl(code));
  return (
    <div className="joinstrip">
      <img src={qr} alt="" />
      <div>
        <small>{t('online.joinAnytime')}</small>
        <b>{code}</b>
      </div>
    </div>
  );
}

interface LobbyProps { code: string; room: Room; host: boolean; uid: string; players: Player[]; names: Names; onExit: () => void }

const RULE_KEY = { star: 'online.ruleStar', sync: 'online.ruleSync', stream: 'online.ruleStream' } as const;

function Lobby({ code, room, host, uid, players, names, onExit }: LobbyProps) {
  const { t } = useTranslation();
  const url = joinUrl(code);
  const qr = useQr(url);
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
    await startGame(code, room, players).catch(() => setStarting(false));
  };

  const stream = room.rule === 'stream';
  return (
    <section id="online" className={stream ? 'center stream' : 'center'}>
      <p className="lbl">{t('online.code')}</p>
      <p className="roomcode">{code}</p>
      <p className="lbl">{t(RULE_KEY[room.rule])}</p>
      <div className="card">
        <img className="qr" src={qr} alt={url} />
        <p className="desc">{t('online.scan')}</p>
        <button className="sub2" onClick={() => void share()}>{copied ? t('online.copied') : t('online.share')}</button>
      </div>
      <div className="card" style={{ textAlign: 'left' }}>
        <p className="lab">{t('online.players', { n: players.length, max: maxPlayers(room.rule) })}</p>
        {stream && !host && <p className="desc">{t('online.streamGuest')}</p>}
        {names.shown && !(stream && !host) && <PlayerList players={players} uid={uid} />}
        {stream && host && <NamesToggle names={names} />}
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

interface RoundProps { code: string; room: Room; host: boolean; uid: string; players: Player[]; answered: string[] }

function Round({ code, room, host, uid, players, answered: now }: RoundProps) {
  const { t, i18n } = useTranslation();
  const { i, qs, star, rule } = room;
  const { q, o } = qs[i];
  const sync = rule === 'sync';
  const stream = rule === 'stream';
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '';
  const list = (ids: string[]) => new Intl.ListFormat(i18n.language).format(ids.map(nameOf));
  const isStar = !sync && uid === star;
  const votes = room.phase === 'reveal' ? room.reveals[i] : undefined;
  const [chosen, setChosen] = useState<number | null>(null);
  const mine = votes?.[uid] ?? chosen;
  const answered = chosen !== null || now.includes(uid);
  const starPicked = now.includes(star);
  const canReveal = sync ? now.length >= 2 : starPicked;

  useEffect(() => { setChosen(null); }, [i]);

  const revealing = useRef(-1);
  const doReveal = () => {
    if (revealing.current === i) return;
    revealing.current = i;
    void reveal(code, i, now).catch(() => { revealing.current = -1; });
  };
  useEffect(() => {
    // 配信は遅延があるので、全員そろっても配信者が自分のタイミングで開ける
    if (host && !stream && room.phase === 'play' && canReveal && now.length >= players.length) doReveal();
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
    // 配信者の画面は映っているので、選んだ答えに色を付けない
    if (stream && isStar) return {};
    return k === mine ? { className: 'pick', style: { background: COLORS[1] } } : { className: 'dim' };
  };
  const chooserCount = (k: number) => (votes ? Object.values(votes).filter((v) => v === k).length : 0);

  const guesses = votes ? Object.entries(votes).filter(([id]) => id !== star) : [];
  const share = (k: number) => (guesses.length ? Math.round((guesses.filter(([, v]) => v === k).length / guesses.length) * 100) : 0);

  const verdict = sync
    ? t(!top.length ? 'online.syncNone' : hit ? 'online.syncHit' : 'online.syncMiss')
    : t(hit ? 'online.you_hit' : 'online.you_miss');

  return (
    <section id="play" className={stream ? 'stream' : undefined}>
      <div className="bar">
        <span>{t('play.qno', { n: i + 1, total: qs.length })}</span>
        <div className="dots">{qs.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
        <span className="lab" style={{ margin: 0 }}>{code}</span>
      </div>
      {stream && host && <JoinStrip code={code} />}
      <div className="card">
        <span className="who" style={{ background: COLORS[isStar ? 1 : 0] }}>
          {sync ? t('online.ruleSync') : isStar ? t('online.youStar') : t('online.star', { name: nameOf(star) })}
        </span>
        <h2 className="q">{q}</h2>
        {!votes && (
          <p className="hint">
            {sync ? t('online.hintSync') : isStar ? t(stream ? 'online.hintStream' : 'online.hintStar') : t('online.hintGuess', { name: nameOf(star) })}
          </p>
        )}
        <div className="opts" key={i}>
          {o.map((text, k) => (
            <button key={k} {...optStyle(k)} onClick={() => pick(k)}>
              {text}
              {sync && votes && chooserCount(k) > 0 && <small className="cnt">{t('online.syncCount', { n: chooserCount(k) })}</small>}
              {stream && votes && <span className="share" style={{ '--w': `${share(k)}%` } as CSSProperties}><b>{share(k)}%</b></span>}
            </button>
          ))}
        </div>

        {!votes ? (
          <>
            <p className="wait">
              {answered ? `${t(stream && isStar ? 'online.pickedSecret' : 'online.picked')}　` : ''}
              {stream
                ? t('online.streamProgress', { n: now.filter((id) => id !== star).length })
                : sync || starPicked ? t('online.progress', { n: now.length, total: players.length }) : t('online.starThinking')}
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
              {stream
                ? t('online.streamHits', { n: winners.length, total: guesses.length })
                : winners.length ? t(sync ? 'online.syncWinners' : 'online.hitters', { names: list(winners) }) : sync ? '' : t('online.nobody')}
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

interface FinalProps { room: Room; host: boolean; uid: string; players: Player[]; names: Names; onExit: () => void }

function Final({ room, host, uid, players, names, onExit }: FinalProps) {
  const { t } = useTranslation();
  const stream = room.rule === 'stream';
  const all = standings(room, players);
  const rows = stream ? all.filter((r) => r.player.id !== room.host) : all;
  const read = all.filter((r) => r.asked).sort((a, b) => b.read / b.asked - a.read / a.asked);
  const pair = stream ? null : bestPair(room, players);

  const rounds = Object.keys(room.reveals).length;
  const mine = all.find((r) => r.player.id === uid);
  // 配信者は当てる側ではないので、リスナーに当ててもらえた率でカードを引く
  const pct = !mine ? 0 : stream && host ? (mine.asked ? Math.round((mine.read / mine.asked) * 100) : 0)
    : rounds ? Math.round((mine.hits / rounds) * 100) : 0;

  useEffect(() => { SE.fan(80); }, []);

  const places = rows.reduce<number[]>((acc, r, k) => [...acc, k && r.hits === rows[k - 1].hits ? acc[k - 1] : k + 1], []);
  // 配信では上位だけ並べ、自分の順位は別に出す
  const shown = stream ? rows.filter((r, k) => places[k] <= 5 && r.hits > 0) : rows;
  const myIndex = rows.findIndex((r) => r.player.id === uid);
  const hardest = stream ? hardestQuestion(room) : null;

  return (
    <section id="res" className={stream ? 'stream' : undefined}>
      <h2 style={{ fontSize: 30, margin: '8px 0 16px' }}>{t('online.resultTitle')}</h2>
      {stream && read[0] && (
        <div className="card bigstat">
          <small>{t('online.streamRate', { name: read[0].player.name })}</small>
          <b>{`${Math.round((read[0].read / read[0].asked) * 100)}%`}</b>
          <small>{t('online.syncRow', { read: read[0].read, asked: read[0].asked })}</small>
        </div>
      )}
      {stream && <p className="lbl">{t('online.streamTop', { name: players.find((p) => p.id === room.host)?.name ?? '' })}</p>}
      <ol className="rank">
        {shown.map((r, k) => (
          <li key={r.player.id} className={r.player.id === uid ? 'me' : ''}>
            <i>{places[k]}</i><span>{names.shown ? r.player.name : '???'}</span>
            <small>{t(room.rule === 'sync' ? 'online.rankSync' : 'online.rank', { n: r.hits })}</small>
          </li>
        ))}
      </ol>
      {stream && host && <NamesToggle names={names} />}
      {stream && myIndex >= 0 && (
        <p className="msg">{t('online.yourPlace', { n: places[myIndex], total: rows.length })}</p>
      )}
      {hardest && (
        <>
          <p className="lbl">{t('online.hardest')}</p>
          <ul className="rank">
            <li><span>{hardest.q}</span><b>{`${hardest.pct}%`}</b></li>
          </ul>
        </>
      )}
      {pair && (
        <>
          <p className="lbl">{t('online.bestPair')}</p>
          <ul className="rank">
            <li><span>{t('online.pairRow', { a: pair[0].name, b: pair[1].name })}</span><small>{t('online.pairCount', { n: pair[2] })}</small></li>
          </ul>
        </>
      )}
      {!stream && read.length > 0 && (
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
      {mine && <CardReward pct={pct} who={mine.player.name} />}
      {!NATIVE && <StoreCard title={t('online.storeTitle')} />}
      <button className="go" onClick={onExit}>{t('online.exit')}</button>
    </section>
  );
}

/** リスナーの正解率がいちばん低かった問題 */
function hardestQuestion(room: Room) {
  let best: { q: string; pct: number } | null = null;
  for (const [key, votes] of Object.entries(room.reveals)) {
    const i = Number(key);
    const guessers = Object.keys(votes).filter((id) => id !== room.host);
    if (!guessers.length) continue;
    const pct = Math.round((guessers.filter((id) => scored(room, i, id)).length / guessers.length) * 100);
    if (!best || pct < best.pct) best = { q: room.qs[i].q, pct };
  }
  return best;
}
