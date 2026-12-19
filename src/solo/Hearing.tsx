import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import think from '../assets/yomi-think.png';
import { SE } from '../lib/sound';
import { Avatar } from './Avatar';
import type { CharId } from './chars';
import type { HearingQuestion } from './hearing';

const LINE_MS = 1100;
const YOMI_LINE_MS = 750;
const TOPIC_AFTER_MS = 1300;
const CUT_AFTER_MS = 1100;
const THINK_FRAME_MS = 900;
/** 考えるヨミの4コマ。0=にやり 1=目を閉じる 2=見上げる 3=にやり（読み切った） */
const THINK_LOOP = [0, 1, 1, 0, 2, 2];

export interface HearingState {
  /** ハンコを押した相談者の発言（何番目か） */
  spot: number | null;
  pick: number | null;
}

type Line = { who: 'yomi' | 'guest'; text: string; guest?: number };

const linesOf = (q: HearingQuestion): Line[] => {
  let g = 0;
  return q.chat.map(([who, text]) => (who === 'guest' ? { who, text, guest: g++ } : { who, text }));
};

function Face({ who, char }: { who: 'yomi' | 'guest'; char: CharId }) {
  return who === 'yomi'
    ? <span className="avatar yface" style={{ '--sheet': `url(${think})` } as CSSProperties} aria-hidden="true" />
    : <Avatar id={char} size={36} />;
}

function Chat({ lines, char, upto, lie, spot, onSpot, canSpot }: {
  lines: Line[];
  char: CharId;
  upto: number;
  lie: number;
  spot: number | null;
  onSpot?: (k: number) => void;
  canSpot: boolean;
}) {
  const { t } = useTranslation('solo');
  return lines.slice(0, upto).map((l, k) => {
    const g = l.guest;
    const tappable = canSpot && g !== undefined && onSpot;
    const mine = g !== undefined && spot === g;
    const isLie = g === lie;
    const cls = ['msg', l.who, tappable && 'tap', mine && 'spotted', spot !== null && isLie && 'lie'];
    return (
      <div key={k} className={cls.filter(Boolean).join(' ')}>
        <Face who={l.who} char={char} />
        <p
          className="line"
          role={tappable ? 'button' : undefined}
          tabIndex={tappable ? 0 : undefined}
          onClick={tappable ? () => onSpot(g) : undefined}
          onKeyDown={tappable ? (e) => { if (e.key === 'Enter' || e.key === ' ') onSpot(g); } : undefined}
        >
          {l.text}
          {mine && isLie && <span className="stamp slam">{t('lie')}</span>}
          {mine && !isLie && <span className="stamp miss">{t('spotMiss')}</span>}
          {!mine && spot !== null && isLie && <span className="stamp">{t('lie')}</span>}
        </p>
      </div>
    );
  });
}

/** 1問分の相談。チャットでタテマエにハンコ → 相談者の悩み → 「あんたは…」→ トゥルースヒアリングで過去を当てる */
export function Hearing({ q, lie, order, char, name, state, say, onSpot, onPick, footer }: {
  q: HearingQuestion;
  lie: number;
  /** 表示順 → 元の選択肢番号 */
  order: number[];
  char: CharId;
  name: string;
  state: HearingState;
  /** 答えたあとのヨミのひとこと */
  say: string;
  onSpot: (k: number, ms: number) => void;
  onPick: (k: number, ms: number) => void;
  footer: React.ReactNode;
}) {
  const { t } = useTranslation('solo');
  const [lines] = useState(() => linesOf(q));
  const [upto, setUpto] = useState(1);
  const [after, setAfter] = useState(0);
  const [truth, setTruth] = useState(false);
  const [frame, setFrame] = useState(0);
  const [log, setLog] = useState(false);
  const since = useRef(0);
  const end = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLDivElement>(null);
  const all = upto >= lines.length;
  const caught = state.spot === lie;
  const answered = state.pick !== null;
  const hit = state.pick === 0;

  useEffect(() => {
    if (all) { since.current = Date.now(); return; }
    const id = setTimeout(() => {
      if (lines[upto].who === 'guest') SE.pass();
      setUpto(upto + 1);
    }, lines[upto].who === 'yomi' ? YOMI_LINE_MS : LINE_MS);
    return () => clearTimeout(id);
  }, [upto, all, lines]);

  useEffect(() => {
    if (state.spot === null || after >= 2) return;
    const id = setTimeout(() => setAfter(after + 1), after ? CUT_AFTER_MS : TOPIC_AFTER_MS);
    return () => clearTimeout(id);
  }, [state.spot, after]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [upto, after, state.spot]);

  useEffect(() => {
    if (!truth) return;
    since.current = Date.now();
    if (answered) return;
    let n = 0;
    const id = setInterval(() => setFrame(THINK_LOOP[++n % THINK_LOOP.length]), THINK_FRAME_MS);
    return () => clearInterval(id);
  }, [truth, answered]);

  useEffect(() => { if (answered) said.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [answered]);

  const spot = (k: number) => {
    SE.stamp();
    (k === lie ? SE.gulp : SE.ng)();
    onSpot(k, Date.now() - since.current);
  };
  const pick = (k: number) => {
    if (answered) return;
    (k === 0 ? SE.ok : SE.ng)();
    setFrame(k === 0 ? 3 : 2);
    onPick(k, Date.now() - since.current);
  };
  const cut = () => {
    if (after < 2) return;
    SE.flip();
    setTruth(true);
    window.scrollTo(0, 0);
  };

  if (!truth) {
    return (
      <div className="hear chatting" onClick={all ? (after >= 2 ? cut : undefined) : () => setUpto(upto + 1)}>
        <div className="chat">
          <Chat lines={lines} char={char} upto={upto} lie={lie} spot={state.spot} canSpot={all && state.spot === null} onSpot={spot} />
          {after >= 1 && (
            <div className={`msg guest topic${caught ? ' flustered' : ''}`}>
              <Avatar id={char} size={36} />
              <p className="line">{q.topic}</p>
            </div>
          )}
          {after >= 2 && (
            <div className="msg yomi cut">
              <Face who="yomi" char={char} />
              <p className="line">{t('hearing.cut')}</p>
            </div>
          )}
          <div ref={end} className="end" />
        </div>
        <p className="spothelp" role="status">
          {state.spot === null ? t(all ? 'hearing.spotHelp' : 'hearing.spotWait') : after >= 2 ? t('hearing.toTruth') : ' '}
        </p>
      </div>
    );
  }

  const spots = ['tl', 'tr', 'bl', 'br'];
  return (
    <div className={`hear truth${answered ? ' done' : ''}`}>
      <div className="tbar">
        <b className="ttl">{t('hearing.title')}</b>
        <button type="button" className="logbtn" onClick={() => { SE.tap(); setLog(true); }}>{t('hearing.log')}</button>
      </div>
      <p className="ask"><span>{t('hearing.cut')}</span>{q.ask}</p>
      <div className="stage">
        <span className="bust" style={{ '--sheet': `url(${think})`, '--x': `${(frame * 100) / 3}%` } as CSSProperties} role="img" aria-label={t('hearing.yomi')} />
        {order.map((k, n) => {
          const cls = ['opt', spots[n], answered && k === 0 && 'right', answered && k === state.pick && k !== 0 && 'wrong', answered && k !== 0 && k !== state.pick && 'dim'];
          return (
            <button key={k} type="button" className={cls.filter(Boolean).join(' ')} style={{ animationDelay: `${0.25 + n * 0.12}s` }} onClick={() => pick(k)} disabled={answered && k !== state.pick && k !== 0}>
              <span>{q.o[k]}</span>
            </button>
          );
        })}
      </div>
      {!answered && <p className="spothelp">{t('hearing.pick')}</p>}
      {answered && (
        <div className="said" ref={said}>
          <div className={`msg yomi say ${hit ? 'ok' : 'ng'}`}>
            <Face who="yomi" char={char} />
            <p className="line">{say}</p>
          </div>
          <div className="msg guest">
            <Avatar id={char} size={36} label={name} />
            <p className="line">{q.reason}</p>
          </div>
          {footer}
        </div>
      )}
      {log && (
        <div id="modal" role="dialog" aria-modal="true" aria-label={t('hearing.logTitle')} onClick={() => setLog(false)}>
          <div className="card hearlog" onClick={(e) => e.stopPropagation()}>
            <h2>{t('hearing.logTitle')}</h2>
            <div className="chat">
              <Chat lines={lines} char={char} upto={lines.length} lie={lie} spot={state.spot} canSpot={false} />
              <div className="msg guest topic"><Avatar id={char} size={36} /><p className="line">{q.topic}</p></div>
            </div>
            <button className="go" onClick={() => { SE.tap(); setLog(false); }}>{t('hearing.close')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
