import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { BackIcon } from '../components/icons';
import haijimaSketch from '../assets/haijima-sketch.png';
import { shuffle } from '../lib/game';
import { playBgm } from '../lib/bgm';
import { NATIVE } from '../lib/native';
import { SE } from '../lib/sound';
import { Avatar, Chibi } from './Avatar';
import { Bag, ICONS } from './Bag';
import { BOOSTS, BOOST_MAX, PLAYS_PER_AD, SCORE_MULT, TIME_MULT, claimGift, loadBag, pickGift, saveBag, watchAd, type Boost } from './bag';
import { Chest, type Prize } from './Chest';
import { Records, loadBest, saveBest } from './Records';
import { Receipt } from './Receipt';
import counterImg from '../assets/counter.png';
import { Story } from './Story';
import { TRUTH_HITS, hasEpisode, markSolved, solved } from './episodes';
import { TREASURES, addTreasure, loadCollection, owned, rollTreasure, treasuresOf } from './treasure';
import { Zukan } from './Zukan';
import { OWN_ANSWERS, dailyChar, dailyRounds, saveDaily, type OwnQuestion } from './daily';
import { ANSWERS, CHARS, CHAR_COLORS, FINAL, GROUPS, HARD, LIE, LOCKED, groupOf, type CharId, type GroupId, type RegularId, type SoloQuestion } from './chars';
import { finalMet, finalRevealed, markMaster, revealFinal } from './final';
import { Seal } from './Seal';
import { Gift } from './Gift';
import { Pixel } from './Pixel';
import { Notebook, Scrawl } from './Notebook';
import { SKETCHES } from './sketches';
import { Hearing } from './Hearing';
import { HEARING_LIES, hearingOf, hearingParts, type HearingQuestion } from './hearing';

const CHAR_KEY = 'ishinSoloChar';
const READY_MS = 2600;
const LIMIT_S = 15;
/** ヒントが出る秒。待つほどはっきりしたヒントが出るが、得点は減る */
const HINT_AT_S = [0, 5, 10];
const TIME_UP = -1;
const AUTO_NEXT_S = 4;
/** タテマエ（ウソのヒント）を答える前に見抜いたときのボーナス */
const SPOT_BONUS = 50;
const NO_PARTS = [0, 0, 0];
// 広告はアプリだけ（Web は広告なしの方針）。開発中はブラウザでも流れを確かめられるようにする
const ASK_AD = NATIVE || import.meta.env.DEV;
/** 初めての人が最初に遊ぶキャラ。ヒントが素直で、ウソとの違いが分かりやすい */
const TUTORIAL_CHAR: CharId = 'oji';
/** 帳面のページ順。グループごとにまとめる */
const PAGES: CharId[] = GROUPS.flatMap((g) => g.chars);

function AdAsk({ char, onDone, onCancel }: { char: CharId; onDone: () => void; onCancel: () => void }) {
  const { t } = useTranslation('solo');
  const name = t(`chars.${char}.name`);
  const [text, setText] = useState(t('adTextLock', { name }));
  const [busy, setBusy] = useState(false);

  const play = async () => {
    SE.tap();
    setBusy(true);
    setText(t('adLoading'));
    // 読み込めないとき（在庫なし・オフライン）は遊べなくしない。途中で閉じたときだけ止める
    if ((await watchAd()) === 'dismissed') {
      setText(t('adDismissed'));
      setBusy(false);
      return;
    }
    onDone();
  };

  return (
    <div id="modal" role="dialog" aria-modal="true" aria-labelledby="adT">
      <div className="card">
        <h2 id="adT">{t('adTitleLock', { name })}</h2>
        <p>{text}</p>
        <button className="go" autoFocus disabled={busy} onClick={() => void play()}>{t('adPlay')}</button>
        {!busy && <button className="sub2" onClick={() => { SE.tap(); onCancel(); }}>{t('adCancel')}</button>}
      </div>
    </div>
  );
}

/** 相談中から明細書まで同じ店内を背景にして、場面がつながって見えるようにする */
const RoomBg = () => <i className="roombg" aria-hidden="true" />;

function Ready({ char, n, first, onGo }: { char: CharId; n: number; first: boolean; onGo: () => void }) {
  const { t } = useTranslation('solo');
  useEffect(() => {
    const id = setTimeout(onGo, READY_MS);
    return () => clearTimeout(id);
  }, [onGo]);
  return (
    <section id="solo" className="ready" onClick={() => { SE.tap(); onGo(); }}>
      <RoomBg />
      <p className="lbl">{t(first ? 'tutorialStart' : 'arrive', { name: t(`chars.${char}.name`), n })}</p>
      <h2>{t('title')}</h2>
      <p className="bubble" style={{ borderColor: CHAR_COLORS[char] }}>{t(`chars.${char}.ready`)}</p>
      <Chibi id={char} label={t(`chars.${char}.name`)} mood="wave" />
      <small>{t('tapToStart')}</small>
    </section>
  );
}

interface Round {
  q: number;
  /** キャラ専用問題（デイリー）のとき true */
  own?: boolean;
  /** 表示順 → 元の選択肢番号 */
  order: number[];
  /** ヒントの表示順。はっきりしたヒント（2）はいつも最後で、ウソは1つ目か2つ目に混ざる */
  hints: number[];
  pick: number | null;
  /** ハンコを押したヒント（hints の値）。1問に1回だけ押せる */
  spot: number | null;
  points: number;
  /** points の内訳 [基本料, 早さボーナス, 連続正解ボーナス] */
  parts: number[];
  bonus: number;
  combo: number;
  /** タテマエ見抜き→トゥルースヒアリングの2フェーズの問題。spot は相談者の何番目の発言か */
  hear?: true;
  spotMs?: number;
  pickMs?: number;
  /** 答えたあとのヨミのひとこと（翻訳キー） */
  say?: string;
}

/** 正解・不正解それぞれ3つから、直前の問題と同じセリフにならないように選ぶ */
const SAYS = 3;
const pickSay = (hit: boolean, prev?: string) => {
  const keys = Array.from({ length: SAYS }, (_, n) => `yomiSay.${hit ? 'hit' : 'miss'}.${n}`).filter((k) => k !== prev);
  return keys[Math.floor(Math.random() * keys.length)];
};

/** ぼんやり→はっきりの順は保ち、ウソはどこにでも入る（最後が本当と決まっていると見抜けるため） */
const hintOrder = () => {
  const order = [0, 2];
  order.splice(Math.floor(Math.random() * 3), 0, LIE);
  return order;
};

/** tutorial では1問目のウソを真ん中に固定し、ぼんやり→ウソ→はっきりの食い違いを体験させる */
const newRounds = (tutorial = false): Round[] =>
  shuffle(ANSWERS.map((_, q) => q)).map((q, n) => ({
    q,
    order: shuffle([0, 1, 2, 3]),
    hints: tutorial && n === 0 ? [0, LIE, 2] : hintOrder(),
    pick: null,
    spot: null,
    points: 0,
    parts: NO_PARTS,
    bonus: 0,
    combo: 0,
  }));

const finalRounds = (): Round[] =>
  shuffle(OWN_ANSWERS[FINAL]!.map((_, q) => q)).map((q) => ({ q, own: true, order: shuffle([0, 1, 2, 3]), hints: hintOrder(), pick: null, spot: null, points: 0, parts: NO_PARTS, bonus: 0, combo: 0 }));

const hearRounds = (qs: HearingQuestion[]): Round[] =>
  shuffle(qs.map((_, q) => q)).map((q) => ({ q, hear: true, order: shuffle([0, 1, 2, 3]), hints: [], pick: null, spot: null, points: 0, parts: NO_PARTS, bonus: 0, combo: 0 }));

const dailyGame = (): Round[] => dailyRounds().map((r) => ({ ...r, pick: null, spot: null, points: 0, parts: NO_PARTS, bonus: 0, combo: 0 }));

const sum = (xs: number[]) => xs.reduce((a, v) => a + v, 0);

/** 早さボーナスの上限。制限時間を変えても相談料の釣り合いが変わらないよう割合で出す */
const SPEED_MAX = 200;
const partsFor = (left: number, combo: number, mult: number) => [100, (left / LIMIT_S) * SPEED_MAX, (combo - 1) * 50].map((v) => Math.round(v * mult));

const NO_BOOST: Record<Boost, boolean> = { time: false, score: false };

const loadChar = (): CharId | null => {
  const c = localStorage.getItem(CHAR_KEY);
  return CHARS.find((x) => x === c) ?? null;
};

/** 初めての練習は短く切り上げて本編へ誘う */
const PRACTICE_N = 3;

export default function Solo({ tutorial = false, daily: startDaily = false, onExit }: { tutorial?: boolean; daily?: boolean; onExit: () => void }) {
  const { t } = useTranslation('solo');
  const { t: td } = useTranslation('daily');
  const questions = t('questions', { returnObjects: true }) as SoloQuestion[];
  const own = td('own', { returnObjects: true }) as Partial<Record<CharId, OwnQuestion[]>>;
  const name = (c: CharId) => t(`chars.${c}.name`);
  const hearingFor = (c: CharId | null) => (c ? hearingOf(t, c) : null);
  const item = (r: Round, c: CharId) => {
    if (r.hear) {
      const h = hearingFor(c)![r.q];
      return { q: t('hearing.cut') + h.ask, o: h.o, hints: [] as string[], reason: h.reason, answer: 0 };
    }
    if (!r.own) {
      const qd = questions[r.q];
      const rc = c as RegularId;
      return { q: qd.q, o: qd.o, hints: qd.hints[rc], reason: qd.reasons[rc], answer: ANSWERS[r.q][rc] };
    }
    const qd = own[c]![r.q];
    return { ...qd, answer: OWN_ANSWERS[c]![r.q] };
  };

  const [rounds, setRounds] = useState<Round[] | null>(() => {
    if (startDaily) return dailyGame();
    if (!tutorial) return null;
    const h = hearingFor(TUTORIAL_CHAR);
    return (h ? hearRounds(h) : newRounds(true)).slice(0, PRACTICE_N);
  });
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [billed, setBilled] = useState(false);
  const [best, setBest] = useState(loadBest);
  const [char, setChar] = useState(() => (startDaily ? dailyChar() : tutorial ? TUTORIAL_CHAR : loadChar()));
  const [group, setGroup] = useState<GroupId>(() => (char ? groupOf(char) : GROUPS[0].id));
  const [asking, setAsking] = useState(false);
  const [ready, setReady] = useState(tutorial || startDaily);
  const [coachOn, setCoachOn] = useState(tutorial && !startDaily);
  const [practice, setPractice] = useState(tutorial && !startDaily);
  const [prize, setPrize] = useState<Prize | null>(null);
  const [chestOpen, setChestOpen] = useState(false);
  const [yomiSays, setYomiSays] = useState(false);
  const [zukan, setZukan] = useState<{ fresh?: string } | null>(null);
  const [shown, setShown] = useState(1);
  const [bag, setBag] = useState(loadBag);
  const [armed, setArmed] = useState(NO_BOOST);
  const [boost, setBoost] = useState(NO_BOOST);
  const [adBusy, setAdBusy] = useState(false);
  const [note, setNote] = useState('');
  const [giftOpen, setGiftOpen] = useState(false);
  const [daily, setDaily] = useState(startDaily);
  const [records, setRecords] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [story, setStory] = useState<'intro' | 'truth' | null>(null);
  /** 包みを開いたあと帳面へ戻る途中（まだ見ていない真相があれば先に見せる） */
  const [leaving, setLeaving] = useState(false);
  const shownAt = useRef(0);
  const limit = LIMIT_S * (boost.time ? TIME_MULT : 1);

  const current = rounds && char && !ready && !done ? rounds[i] : null;
  const scene = zukan || !rounds || !char ? 'top' : done || story === 'truth' ? 'truth' : 'think';
  useEffect(() => playBgm(scene), [scene]);
  const waiting = current?.pick === null && !current.hear;

  const pick = useCallback((k: number) => {
    if (!char) return;
    // 時間を延ばしても、早く答えたときの点は普段と同じ割合にする
    const left = Math.max(0, limit - Math.floor((Date.now() - shownAt.current) / 1000)) / (limit / LIMIT_S);
    const mult = boost.score ? SCORE_MULT : 1;
    setRounds((rs) => {
      if (!rs || rs[i].pick !== null) return rs;
      const hit = k === item(rs[i], char).answer;
      (hit ? SE.ok : SE.ng)();
      const combo = hit ? (rs[i - 1]?.combo ?? 0) + 1 : 0;
      const parts = hit ? partsFor(left, combo, mult) : NO_PARTS;
      return rs.map((x, n) => (n === i ? { ...x, pick: k, combo, parts, points: parts.reduce((a, v) => a + v, 0), say: pickSay(hit, rs[i - 1]?.say) } : x));
    });
  }, [char, i, limit, boost.score]);

  const spotLie = (k: number) => {
    const h = rounds?.[i].hints[k];
    if (h === undefined || k >= shown) return;
    const mult = boost.score ? SCORE_MULT : 1;
    setRounds((rs) => {
      if (!rs || rs[i].pick !== null || rs[i].spot !== null) return rs;
      const caught = h === LIE;
      SE.stamp();
      if (caught) SE.gulp();
      else SE.ng();
      return rs.map((x, n) => (n === i ? { ...x, spot: h, bonus: caught ? Math.round(SPOT_BONUS * mult) : 0 } : x));
    });
  };

  const lieOf = (r: Round) => (r.hear ? HEARING_LIES[char!]![r.q] : LIE);
  const hearSpot = (k: number, ms: number) =>
    setRounds((rs) => rs && (rs[i].spot !== null ? rs : rs.map((x, n) => (n === i ? { ...x, spot: k, spotMs: ms } : x))));
  const hearPick = (k: number, ms: number) => {
    const mult = boost.score ? SCORE_MULT : 1;
    setRounds((rs) => {
      if (!rs || rs[i].pick !== null) return rs;
      const r = rs[i];
      const hit = k === 0;
      const combo = hit ? (rs[i - 1]?.combo ?? 0) + 1 : 0;
      const parts = hearingParts(hit, r.spot === lieOf(r), r.spotMs ?? 0, ms, mult, boost.time ? TIME_MULT : 1);
      return rs.map((x, n) => (n === i ? { ...x, pick: k, pickMs: ms, combo, parts, points: sum(parts), say: pickSay(hit, rs[i - 1]?.say) } : x));
    });
  };

  useEffect(() => {
    if (!waiting) return;
    shownAt.current = Date.now();
    setShown(1);
    const ids = HINT_AT_S.slice(1).map((s, k) => setTimeout(() => { SE.pass(); setShown(k + 2); }, s * 1000));
    ids.push(setTimeout(() => pick(TIME_UP), limit * 1000));
    return () => ids.forEach(clearTimeout);
  }, [waiting, pick, limit]);

  const [revealed, setRevealed] = useState(finalRevealed);
  const unveiling = !revealed && finalMet() && group === 'mystery' && !rounds;
  useEffect(() => {
    if (!unveiling) return;
    const ids = [setTimeout(() => SE.shatter(), 350), setTimeout(() => { revealFinal(); setRevealed(true); }, 1600)];
    return () => ids.forEach(clearTimeout);
  }, [unveiling]);
  const [page, setPage] = useState(() => Math.max(0, PAGES.indexOf(char ?? PAGES[0])));
  /** 1回目のタップで相談開始のハンコが浮き、2回目で始まる */
  const [primed, setPrimed] = useState(false);
  const openPage = (n: number) => {
    const c = PAGES[n];
    setPage(n);
    setPrimed(false);
    setGroup(groupOf(c));
    // まだ現れていない最後の相談者のページは見せるだけで、選ばない
    if (c === FINAL && !finalMet()) return;
    setChar(c);
    localStorage.setItem(CHAR_KEY, c);
  };
  useEffect(() => {
    if (rounds) return;
    if (!char) openPage(page);
    // デイリーから戻ったときなど、選んでいるキャラのページに合わせる
    else if (PAGES[page] !== char && !(PAGES[page] === FINAL && !finalMet())) setPage(PAGES.indexOf(char));
  });
  const tapPage = () => {
    if (PAGES[page] !== char) return;
    if (primed) start();
    else { SE.tap(); setPrimed(true); }
  };
  const locked = char !== null && LOCKED.includes(char);
  const counted = ASK_AD && !locked;
  const begin = () => {
    SE.start();
    const used = { time: armed.time && bag.time > 0, score: armed.score && bag.score > 0 };
    setBag(saveBag({
      ...bag,
      plays: counted ? bag.plays - 1 : bag.plays,
      time: bag.time - (used.time ? 1 : 0),
      score: bag.score - (used.score ? 1 : 0),
    }));
    setBoost(used);
    setArmed(NO_BOOST);
    setNote('');
    setCoachOn(false);
    setPractice(false);
    setAsking(false); setPrize(null); setDaily(false); const h = hearingFor(char);
    setRounds(char === FINAL ? finalRounds() : h ? hearRounds(h) : newRounds()); setI(0); setDone(false); setReady(true);
    if (char && hasEpisode(char) && !solved(char)) setStory('intro');
  };
  const go = useCallback(() => setReady(false), []);
  // マダム・ルナは回数と関係なく毎回広告。ほかのキャラは広告1回で3ゲーム遊べる
  const start = () => {
    if (ASK_AD && locked) { SE.tap(); setAsking(true); }
    else begin();
  };
  const adAsk = asking && char && <AdAsk char={char} onDone={begin} onCancel={() => setAsking(false)} />;

  const withAd = async (fail: string, reward: () => void, rewardOnFail = false) => {
    setAdBusy(true);
    setNote(t('adLoading'));
    const r = await watchAd();
    setAdBusy(false);
    if (r === 'dismissed') { setNote(t('bag.dismissed')); return; }
    // チャージは遊べなくしないよう読み込み失敗でも渡す。アイテムは広告の見返りなので渡さない
    if (r === 'failed' && !rewardOnFail) { setNote(fail); return; }
    setNote('');
    reward();
  };
  const charge = () => withAd('', () => {
    SE.ok();
    setBag((b) => saveBag({ ...b, plays: b.plays + PLAYS_PER_AD }));
    setNote(t('bag.charged', { n: PLAYS_PER_AD }));
  }, true);
  const refill = (b: Boost) => withAd(t('bag.failed'), () => {
    SE.ok();
    setBag((x) => saveBag({ ...x, [b]: Math.min(BOOST_MAX, x[b] + 1) }));
    setArmed((a) => ({ ...a, [b]: true }));
  });
  const gift = () => withAd(t('bag.failed'), () => {
    const col = loadCollection();
    const treasure = pickGift(col, char);
    setBag((b) => claimGift(b));
    if (!treasure) return;
    const { isNew, shards } = addTreasure(col, treasure);
    setPrize({ treasure, isNew, shards, perfect: false });
    setBagOpen(false);
    setGiftOpen(true);
  });
  const quit = () => {
    SE.tap();
    setCoachOn(false);
    setPractice(false);
    setRounds(null);
    if (!daily) return;
    // トップから始めたデイリーを途中でやめたらトップへ戻す
    if (!done) { onExit(); return; }
    const c = loadChar();
    setDaily(false);
    setChar(c);
    if (c) setGroup(groupOf(c));
  };

  if (zukan) {
    return <Zukan initial={prize?.treasure.char ?? (char && treasuresOf(char).length ? char : 'oji')} fresh={zukan.fresh} onBack={() => { setZukan(null); setRounds(null); }} />;
  }

  if (!rounds || !char) {
    const col = loadCollection();
    return (
      <section id="solo" className="book">
        <div className="ph">
          <button className="ib" aria-label={t('back')} onClick={() => { SE.tap(); onExit(); }}><BackIcon /></button>
          <button className="recbtn" onClick={() => { SE.tap(); setRecords(true); }}>🏆 {t('records.btn')}</button>
        </div>
        <div className="groups" role="tablist">
          {GROUPS.map((g) => (
            <button key={g.id} role="tab" aria-selected={g.id === group} onClick={() => { SE.page(); openPage(PAGES.indexOf(g.chars[0])); }}>
              {t(`groups.${g.id}`)}
            </button>
          ))}
        </div>
        <Notebook page={page} total={PAGES.length} onTurn={openPage} onTap={tapPage}>
          {(() => {
            const c = PAGES[page];
            const sealed = c === FINAL && !finalMet();
            // 最後の相談者は、影が砕けて正体が出るまで似顔絵を見せない
            const face = c === FINAL && !revealed ? undefined : SKETCHES[c];
            return (
              <div className="pg" style={{ '--tilt': `${(page % 3) - 1}deg` } as CSSProperties}>
                <p className="chap">{t(`groups.${groupOf(c)}`)}</p>
                <div className="sitter">
                  <figure className={face ? 'portrait' : 'portrait px'}>
                    {face ? <img src={face} alt="" draggable={false} />
                      : c === FINAL ? <Seal id={c} size={104} sealed={sealed} breaking={!sealed && !revealed} />
                        : <Avatar id={c} size={104} />}
                  </figure>
                  {HARD.includes(c) && !sealed && <i className="hanko hard">{t('hard')}</i>}
                  <div className="about">
                    <b className={c === FINAL && !revealed && !sealed ? 'unveil' : undefined}><Scrawl text={sealed ? t('final.sealed') : name(c)} /></b>
                    <small>{sealed ? t('final.hint') : t(`chars.${c}.profile`)}</small>
                  </div>
                </div>
                <div className="foot">
                  <div className="tally">
                    {treasuresOf(c).length > 0 && <span>{t('got', { n: owned(col, c), total: treasuresOf(c).length })}</span>}
                    <button onClick={() => { SE.tap(); setZukan({}); }}>{t('zukanBtn', { n: owned(col), total: TREASURES.length })}</button>
                  </div>
                  {!sealed && (
                    <div className="act">
                      {ASK_AD && LOCKED.includes(c) && <small>{t('locked')}</small>}
                      {counted && bag.plays > 0 && <small>{t('bag.left', { n: bag.plays })}</small>}
                      {counted && bag.plays <= 0 ? (
                        <button className="hanko go-stamp charge" disabled={adBusy} onClick={() => { SE.tap(); void charge(); }}>
                          {t('bag.charge', { n: PLAYS_PER_AD })}
                        </button>
                      ) : (
                        <button className={primed ? 'hanko go-stamp primed' : 'hanko go-stamp'} onClick={start}>
                          <span>{t('book.start')}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </Notebook>
        {ASK_AD && (
          <button className="bagbtn" onClick={() => { SE.tap(); setNote(''); setBagOpen(true); }}>
            <b>{t('bag.title')}</b>
            <span className="have">
              {BOOSTS.map((b) => (
                <span key={b} className={armed[b] ? 'on' : undefined}>
                  <Pixel sprite={ICONS[b]} size={22} label={t(`bag.${b}`)} />×{bag[b]}
                </span>
              ))}
            </span>
            {BOOSTS.some((b) => armed[b]) && <small>{t('bag.armed')}</small>}
            <i aria-hidden="true">›</i>
          </button>
        )}
        {note && !bagOpen && <p className="note" role="status">{note}</p>}
        {adAsk}
        {bagOpen && (
          <div id="modal" role="dialog" aria-modal="true" aria-label={t('bag.title')} onClick={() => { if (!adBusy) setBagOpen(false); }}>
            <div className="card bagmodal" onClick={(e) => e.stopPropagation()}>
              <Bag
                bag={bag}
                armed={armed}
                busy={adBusy}
                giftLeft={pickGift(col, char) !== null}
                onArm={(b) => setArmed((a) => ({ ...a, [b]: !a[b] }))}
                onRefill={(b) => void refill(b)}
                onGift={() => void gift()}
              />
              {note && <p className="note" role="status">{note}</p>}
              <button className="go" disabled={adBusy} onClick={() => { SE.tap(); setNote(''); setBagOpen(false); }}>{t('bag.close')}</button>
            </div>
          </div>
        )}
        {records && <Records best={best} onClose={() => setRecords(false)} />}
        {prize && giftOpen && (
          <Chest
            prize={prize}
            onClose={() => { setPrize(null); setGiftOpen(false); }}
            onZukan={() => { setZukan({ fresh: prize.isNew ? prize.treasure.id : undefined }); setPrize(null); setGiftOpen(false); }}
          />
        )}
      </section>
    );
  }

  const coaching = coachOn && i === 0;
  const episode = hasEpisode(char) && !practice && !daily;

  if (story) {
    return (
      <Story
        char={char}
        part={story}
        onDone={() => {
          if (story === 'truth') markSolved(char);
          setStory(null);
          if (leaving) { setLeaving(false); quit(); }
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (ready) return <Ready char={char} n={rounds.length} first={coaching} onGo={go} />;

  const isHit = (r: Round) => r.pick === item(r, char).answer;
  const hits = rounds.filter(isHit).length;
  const score = rounds.reduce((a, r) => a + r.points + r.bonus, 0);
  const spotted = rounds.filter((r) => r.spot === lieOf(r)).length;

  if (done) {
    const total = rounds.length;
    const rate = hits / total;
    const heard = rounds[0].hear;
    const fee = (k: number) => sum(rounds.map((r) => r.parts[k] ?? 0));
    const secs = (ms: (r: Round) => number | undefined) => (sum(rounds.map((r) => ms(r) ?? 0)) / 1000).toFixed(1);
    const truthOpen = episode && hits >= TRUTH_HITS;
    const askTruth = () => {
      if (!episode) return;
      SE.tap();
      if (truthOpen) setStory('truth');
      else setYomiSays(true);
    };
    const leave = () => {
      setPrize(null);
      if (truthOpen && !solved(char)) { setLeaving(true); setStory('truth'); }
      else quit();
    };
    return (
      <section id="res" className={billed ? undefined : 'billing'}>
        <RoomBg />
        <div className={`billwrap${truthOpen ? ' can' : ''}`} onClick={episode ? askTruth : undefined}>
          <Receipt
            rows={heard ? [
              [t('bill.base', { n: hits }), fee(0)],
              [t('bill.spot', { n: spotted }), fee(2)],
              [t('bill.spotTime', { s: secs((r) => r.spotMs) }), fee(3)],
              [t('bill.truthTime', { s: secs((r) => r.pickMs) }), fee(1)],
            ] : [
              [t('bill.base', { n: hits }), fee(0)],
              [t('bill.speed'), fee(1)],
              [t('bill.streak'), fee(2)],
              [t('bill.spot', { n: spotted }), sum(rounds.map((r) => r.bonus))],
            ]}
            total={score}
            boosted={boost.score}
            rank={practice ? null : rate >= 0.9 ? 9 : rate >= 0.5 ? 5 : 0}
            onDone={() => { setBilled(true); SE.fan((hits / total) * 100); }}
          />
        </div>
        <p className="msg">{practice ? t('practiceDone') : t(`msg${rate >= 0.9 ? 9 : rate >= 0.7 ? 7 : rate >= 0.4 ? 4 : 0}`, { name: name(char) })}</p>
        <div className={`desk${billed ? ' in' : ''}`}>
          <button type="button" className={`host${truthOpen ? ' can' : ''}`} onClick={askTruth} disabled={!episode} aria-label={t('story.yomi')}>
            <Chibi id="yomi" mood={yomiSays ? 'miss' : 'idle'} />
          </button>
          {yomiSays && <p className="bubble say">{t('story.notYet', { n: TRUTH_HITS })}</p>}
          <div className="guest"><Chibi id={char} label={name(char)} mood={rate >= 0.7 ? 'hit' : 'idle'} /></div>
          {!yomiSays && <p className="bubble guestsay" style={{ borderColor: CHAR_COLORS[char] }}>{t(`chars.${char}.${rate >= 0.7 ? 'hit' : 'miss'}`)}</p>}
          <div className="counter">
            <img className="desk-img" src={counterImg} alt="" />
            {prize && !chestOpen && (
              <button type="button" className="parcel" onClick={() => { SE.flip(); setChestOpen(true); }} aria-label={t('chestBtn')}>
                <i className="shade" />
                <Gift char={prize.treasure.char} scale={0.9} />
              </button>
            )}
          </div>
        </div>
        {prize && !chestOpen && <p className="deskhint">☝ {t('chestTap')}</p>}
        {truthOpen && <p className="deskhint">{t('story.tapTruth')}</p>}
        {!prize && <button className="go" onClick={quit}>{t(practice ? 'practiceGo' : 'again')}</button>}
        {prize && chestOpen && <Chest prize={prize} start="open" brief onClose={leave} />}
      </section>
    );
  }

  const r = rounds[i];
  const qd = item(r, char);
  const answer = qd.answer;
  const answered = r.pick !== null;
  const ok = isHit(r);

  const next = () => {
    SE.tap();
    if (i + 1 < rounds.length) { setShown(1); setI(i + 1); return; }
    setDone(true);
    setBilled(false);
    setYomiSays(false);
    window.scrollTo(0, 0);
    if (daily) saveDaily(score, hits, rounds.length);
    if (!daily && !practice && hits / rounds.length >= 0.9) markMaster(char);
    setChestOpen(false);
    if (!daily && !practice && score > (best[char]?.score ?? 0)) {
      const items = BOOSTS.filter((b) => boost[b]);
      setBest(saveBest({ ...best, [char]: items.length ? { score, items } : { score } }));
    }
    if (!treasuresOf(char).length) return;
    const col = loadCollection();
    // 練習の全問正解で★★★確定にすると、本編の全問正解のごほうびが薄れる
    const treasure = rollTreasure(col, char, practice ? Math.min(hits, rounds.length - 1) : hits, rounds.length);
    const { isNew, shards } = addTreasure(col, treasure);
    setPrize({ treasure, isNew, shards, perfect: !practice && hits === rounds.length });
  };

  const optClass = (k: number) => {
    if (!answered) return undefined;
    if (k === answer) return 'pick';
    return k === r.pick ? 'mine' : 'dim';
  };

  const bar = (
    <div className="bar">
      <span>{t('qno', { n: i + 1, total: rounds.length })}</span>
      <div className="dots">{rounds.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
      <button className="quit" onClick={quit}>{t('quit')}</button>
    </div>
  );

  if (r.hear) {
    return (
      <section id="solo" className="hearing">
        <RoomBg />
        {bar}
        <Hearing
          key={i}
          q={hearingFor(char)![r.q]}
          lie={lieOf(r)}
          order={r.order}
          char={char}
          name={name(char)}
          state={{ spot: r.spot, pick: r.pick }}
          onSpot={hearSpot}
          onPick={hearPick}
          say={r.say ? t(r.say) : ''}
          footer={<button className="go" onClick={next}>{t(i + 1 < rounds.length ? 'next' : 'seeResult')}</button>}
        />
      </section>
    );
  }

  return (
    <section id="solo" className={answered ? 'docked' : undefined}>
      {bar}
      <div className="timer">
        <div className="track">
          {HINT_AT_S.slice(1).map((s) => <b key={s} className="tick" style={{ left: `${(s / limit) * 100}%` }} />)}
          <i key={i} style={{ animationDuration: `${limit}s`, animationPlayState: answered ? 'paused' : 'running', background: CHAR_COLORS[char] }} />
        </div>
        <b>{t('score', { n: score })}</b>
      </div>
      {BOOSTS.some((b) => boost[b]) && (
        <p className="boosts">{BOOSTS.filter((b) => boost[b]).map((b) => <span key={b}>{t(`bag.${b}On`)}</span>)}</p>
      )}
      <div className="card">
        {coaching && <p className={`coach${answered ? ' after' : ''}`}>{t(answered ? 'coachAfter' : 'coach')}</p>}
        <div className={`talker${r.spot === LIE ? ' flustered' : ''}`} key={`talker-${i}`}>
          <div className="sitter">
            {char === FINAL
              ? <span className={`sketch${r.spot === LIE ? ' shaken' : ''}`} style={{ '--sheet': `url(${haijimaSketch})` } as CSSProperties} role="img" aria-label={name(char)} />
              : <Chibi id={char} label={name(char)} mood={answered ? (ok ? 'hit' : 'miss') : 'idle'} />}
            {r.spot === LIE && <i className="sweat" aria-hidden="true" />}
            {r.spot === LIE && <span className="gulp">{t('gulp')}</span>}
          </div>
          <div className="said">
            {answered && <p className="bubble side reason" style={{ borderColor: CHAR_COLORS[char] }}>{qd.reason}</p>}
            <div className="hints" key={`hints-${i}`}>
              {r.hints.map((h, k) => {
                const tappable = !answered && r.spot === null && k < shown;
                const mine = r.spot === h;
                const cls = ['bubble', k ? 'more' : 'side', !answered && k >= shown && 'wait', tappable && 'tap', mine && 'spotted', mine && h !== LIE && 'wrong', (answered || r.spot === LIE) && h === LIE && 'lie'];
                return (
                  <p
                    key={h}
                    className={cls.filter(Boolean).join(' ')}
                    style={{ borderColor: CHAR_COLORS[char] }}
                    role={tappable ? 'button' : undefined}
                    tabIndex={tappable ? 0 : undefined}
                    onClick={tappable ? () => spotLie(k) : undefined}
                    onKeyDown={tappable ? (e) => { if (e.key === 'Enter' || e.key === ' ') spotLie(k); } : undefined}
                  >
                    {qd.hints[h]}
                    {mine && h === LIE && <span className="stamp slam">{t('lie')}</span>}
                    {mine && h !== LIE && <span className="stamp miss">{t('spotMiss')}</span>}
                    {!mine && answered && h === LIE && <span className="stamp">{t('lie')}</span>}
                    {mine && h === LIE && <span className="spotpts">{t('spotHit', { n: r.bonus })}</span>}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
        {!answered && <p className="spothelp" style={r.spot === null ? undefined : { visibility: 'hidden' }}>{t('spotHelp')}</p>}
        <p className="hint">{t('ask', { name: name(char) })}</p>
        <h2 className="q">{qd.q}{r.own && char !== FINAL && <i className="tag own">{td('ownTag')}</i>}</h2>
        <div className="opts" key={`opts-${i}`}>
          {r.order.map((k) => (
            <button
              key={k}
              className={optClass(k)}
              style={answered && k === answer ? { background: CHAR_COLORS[char] } : undefined}
              onClick={() => pick(k)}
            >
              {qd.o[k]}
            </button>
          ))}
        </div>
        {answered && (
          <div style={{ marginTop: 16 }}>
            <p className={`verdict yomisay ${ok ? 'ok' : 'ng'}`}>
              {r.pick === TIME_UP ? t('timeUp') : r.say && t(r.say)}
              {ok && <span className="pts">{t('plus', { n: r.points })}</span>}
              {r.combo >= 2 && <span className="combo">{t('combo', { n: r.combo })}</span>}
            </p>
            <p className="answer">{t('theirAnswer', { name: name(char) })}<b>{qd.o[answer]}</b></p>
            <button className="go auto dock" onClick={next}>
              {!coaching && <span className="fill" style={{ animationDuration: `${AUTO_NEXT_S}s` }} onAnimationEnd={next} />}
              {t(i + 1 < rounds.length ? 'next' : 'seeResult')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
