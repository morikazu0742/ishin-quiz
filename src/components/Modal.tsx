import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Pack } from '../data/packs';
import { NATIVE, buy, showAd } from '../lib/native';
import { SE } from '../lib/sound';

function Frame({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div id="modal" role="dialog" aria-modal="true" aria-labelledby="mT">
      <div className="card">
        <h2 id="mT">{title}</h2>
        <p id="mS">{text}</p>
        <div id="mB">{children}</div>
        <p className="demo" id="demo" hidden={NATIVE}>※ ブラウザ版はデモのため、本物の広告・課金は発生しません</p>
      </div>
    </div>
  );
}

/** OK だけのお知らせ */
export function MessageModal({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  return (
    <Frame title={title} text={text}>
      <button className="go" id="mGo" autoFocus onClick={() => { SE.tap(); onClose(); }}>OK</button>
    </Frame>
  );
}

interface PackProps {
  pack: Pack;
  price: string;
  /** 広告の読み込み中・購入処理中は true（戻るボタンで閉じないように） */
  setBusy: (b: boolean) => void;
  onUnlock: () => void;
  onClose: () => void;
  /** 購入が保留になったときのお知らせ */
  onPending: () => void;
}

/** 広告で解放（ad）・購入（paid）のポップアップ */
export function PackModal({ pack, price, setBusy, onUnlock, onClose, onPending }: PackProps) {
  const ad = pack.lock === 'ad';
  const [text, setText] = useState(ad ? `短い広告を見ると無料で遊べます（${pack.d}）` : `${pack.d}。一度買えばずっと遊べます。`);
  const [disabled, setDisabled] = useState(false);
  // ブラウザ版のデモ広告の残り秒数（null ならデモ広告は流していない）
  const [count, setCount] = useState<number | null>(null);
  const working = useRef(false);
  const unlockRef = useRef(onUnlock);
  useEffect(() => { unlockRef.current = onUnlock; });

  useEffect(() => {
    if (count === null) return;
    if (count <= 0) { unlockRef.current(); return; }
    const t = setTimeout(() => { setCount(count - 1); SE.tick(); }, 1000);
    return () => clearTimeout(t);
  }, [count]);

  const run = async (job: () => Promise<void>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setDisabled(true);
    try {
      await job();
    } finally {
      working.current = false;
      setBusy(false);
    }
  };

  const watchAd = () => {
    if (!NATIVE) {
      setText('広告を再生中…');
      setCount(5);
      return;
    }
    void run(async () => {
      setText('広告を読み込み中…');
      try {
        await showAd();
        onUnlock();
      } catch (e) {
        setText(String((e as Error)?.message) === 'dismissed'
          ? '最後まで見ると解放されます。もう一度どうぞ。'
          : '広告を読み込めませんでした。通信を確認して、少し待ってからお試しください。');
        setDisabled(false);
      }
    });
  };

  const purchase = () => {
    if (!NATIVE) { onUnlock(); return; }
    void run(async () => {
      try {
        const r = await buy(pack);
        if (r === 'ok') onUnlock();
        else onPending();
      } catch (e) {
        // キャンセルもここに来る。何も買われていないので、そのまま閉じずに戻す
        console.warn('purchase', e);
        setText('購入は完了しませんでした。');
        setDisabled(false);
      }
    });
  };

  return (
    <Frame title={pack.name} text={text}>
      {count !== null ? (
        <div id="adbox">ここに動画広告が入ります<b id="adc">{count}</b></div>
      ) : (
        <>
          <button className="go" id="mGo" autoFocus disabled={disabled} onClick={ad ? watchAd : purchase}>
            {ad ? '広告を見て解放する' : `${price}で購入する`}
          </button>
          <button className="sub2" id="mNo" onClick={() => { SE.tap(); onClose(); }}>やめる</button>
        </>
      )}
    </Frame>
  );
}

export function Toast({ text }: { text: string | null }) {
  return <div id="toast" className={text ? undefined : 'hide'} role="status" aria-live="polite">{text}</div>;
}
