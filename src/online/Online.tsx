import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import type { Pack, Question } from '../data/packs';
import { shuffle } from '../lib/game';
import { NATIVE } from '../lib/native';
import { SE } from '../lib/sound';
import { StoreCard } from './StoreCard';
import { CODE_LENGTH, NAME_KEY, RoomError, createRoom, joinRoom, normalizeCode, type Rule } from './room';
import { RoomView } from './RoomView';

const LENGTHS = [5, 10, 15];
// 幹事はアプリで広告を見る前提なので、ブラウザは参加専用（開発中は試せるように作成も出す）
const CAN_HOST = NATIVE || import.meta.env.DEV;
const RULES: [Rule, string][] = [['star', 'Star'], ['sync', 'Sync'], ['stream', 'Stream']];
// 夫婦向けのパックは大人数だと答えにくいので、だれとでも遊べるパックを先に選んでおく
const GROUP_PACK = 'party';

interface Props {
  initialCode: string;
  packs: Pack[];
  onExit: () => void;
}

export default function Online({ initialCode, packs, onExit }: Props) {
  const { t } = useTranslation();
  const [room, setRoom] = useState<string | null>(null);
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  const [code, setCode] = useState(normalizeCode(initialCode));
  const [rule, setRule] = useState<Rule>('star');
  const [pack, setPack] = useState(packs.some((p) => p.id === GROUP_PACK) ? GROUP_PACK : (packs[0]?.id ?? 'base'));
  const [len, setLen] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const errRef = useRef<HTMLParagraphElement>(null);

  // 下の「参加する」から押すとエラーが画面外になるので見える位置まで戻す
  useEffect(() => { if (error) errRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [error]);

  if (room) return <RoomView code={room} onExit={() => { setRoom(null); onExit(); }} />;

  const run = async (action: (name: string) => Promise<string>) => {
    const n = name.trim();
    if (!n) { setError(t('online.errName')); return; }
    SE.tap();
    localStorage.setItem(NAME_KEY, n);
    setBusy(true);
    setError('');
    try {
      setRoom(await action(n));
      SE.start();
    } catch (e) {
      const reason = e instanceof RoomError ? e.reason : 'unavailable';
      setError(t(`online.err${reason[0].toUpperCase()}${reason.slice(1)}`, { n: e instanceof RoomError ? e.max : 0 }));
    } finally {
      setBusy(false);
    }
  };

  const create = () => run((n) => {
    const all = t(pack, { ns: 'questions', returnObjects: true }) as Question[];
    const qs = shuffle(all).slice(0, len).map(([q, o]) => ({ q, o: [...o] }));
    return createRoom(n, rule, qs);
  });
  const join = () => run(async (n) => { await joinRoom(code, n); return code; });

  const joinCard = (
    <div className="card">
      <h3>{t('online.joinTitle')}</h3>
      <label className="field">{t('online.code')}
        <input className="code" value={code} inputMode="text" autoCapitalize="characters" autoComplete="off" maxLength={CODE_LENGTH}
          onChange={(e) => setCode(normalizeCode(e.target.value))} />
      </label>
      <button className="go" disabled={busy || code.length !== CODE_LENGTH} onClick={() => void join()}>
        {busy ? t('online.busy') : t('online.join')}
      </button>
    </div>
  );

  const createCard = CAN_HOST ? (
    <div className="card">
      <h3>{t('online.createTitle')}</h3>
      <p className="desc">{t('online.createDesc')}</p>
      <p className="lab">{t('online.ruleLabel')}</p>
      <div className="packs">
        {RULES.map(([r, key]) => (
          <button key={r} className="pk" aria-pressed={r === rule} onClick={() => { SE.tap(); setRule(r); }}>
            <b>{t(`online.rule${key}`)}</b>
            <small>{t(`online.rule${key}Desc`)}</small>
          </button>
        ))}
      </div>
      <p className="lab">{t('title.packLabel')}</p>
      <div className="packs">
        {packs.map((pk) => (
          <button key={pk.id} className="pk" aria-pressed={pk.id === pack} onClick={() => { SE.tap(); setPack(pk.id); }}>
            <b>{t(`packs.${pk.id}.name`)}</b>
            <small>{t(`packs.${pk.id}.desc`)}</small>
          </button>
        ))}
      </div>
      <p className="lab">{t('title.lengthLabel')}</p>
      <div className="seg">
        {LENGTHS.map((n) => (
          <button key={n} aria-pressed={n === len} onClick={() => { SE.tap(); setLen(n); }}>{t('title.length', { n })}</button>
        ))}
      </div>
      <button className="go" disabled={busy} onClick={() => void create()}>{busy ? t('online.busy') : t('online.create')}</button>
    </div>
  ) : <StoreCard title={t('online.hostInApp')} />;

  return (
    <section id="online">
      <div className="ph">
        <button className="ib" aria-label={t('settings.back')} onClick={() => { SE.tap(); onExit(); }}><BackIcon /></button>
        <h2>{t('online.title')}</h2>
      </div>
      <div className="card">
        <label className="field">{t('online.name')}
          <input value={name} maxLength={10} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
        </label>
        {error && <p ref={errRef} className="err" role="alert">{error}</p>}
      </div>
      {(initialCode || !CAN_HOST) && joinCard}
      {createCard}
      {!initialCode && CAN_HOST && joinCard}
    </section>
  );
}
