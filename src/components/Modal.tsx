import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Pack } from '../data/packs';
import { NATIVE, buy, showAd } from '../lib/native';
import { SE } from '../lib/sound';

function Frame({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div id="modal" role="dialog" aria-modal="true" aria-labelledby="mT">
      <div className="card">
        <h2 id="mT">{title}</h2>
        <p id="mS">{text}</p>
        <div id="mB">{children}</div>
        <p className="demo" id="demo" hidden={NATIVE}>{t('modal.demo')}</p>
      </div>
    </div>
  );
}

export function MessageModal({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Frame title={title} text={text}>
      <button className="go" id="mGo" autoFocus onClick={() => { SE.tap(); onClose(); }}>{t('modal.ok')}</button>
    </Frame>
  );
}

interface PackProps {
  pack: Pack;
  price: string;
  /** 戻るボタンで閉じさせないため、処理中であることを App に伝える */
  setBusy: (b: boolean) => void;
  onUnlock: () => void;
  onClose: () => void;
  onPending: () => void;
}

export function PackModal({ pack, price, setBusy, onUnlock, onClose, onPending }: PackProps) {
  const { t } = useTranslation();
  const ad = pack.lock === 'ad';
  const desc = t(`packs.${pack.id}.desc`);
  const [text, setText] = useState(t(ad ? 'modal.adText' : 'modal.buyText', { desc }));
  const [disabled, setDisabled] = useState(false);
  const [demoCount, setCount] = useState<number | null>(null);
  const working = useRef(false);
  const unlockRef = useRef(onUnlock);
  useEffect(() => { unlockRef.current = onUnlock; });

  useEffect(() => {
    if (demoCount === null) return;
    if (demoCount <= 0) { unlockRef.current(); return; }
    const t = setTimeout(() => { setCount(demoCount - 1); SE.tick(); }, 1000);
    return () => clearTimeout(t);
  }, [demoCount]);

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
      setText(t('modal.adPlaying'));
      setCount(5);
      return;
    }
    void run(async () => {
      setText(t('modal.adLoading'));
      try {
        await showAd();
        onUnlock();
      } catch (e) {
        setText(t(String((e as Error)?.message) === 'dismissed' ? 'modal.adDismissed' : 'modal.adFailed'));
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
        // キャンセルもここに来る。何も買われていないので閉じずに戻す
        console.warn('purchase', e);
        setText(t('modal.buyFailed'));
        setDisabled(false);
      }
    });
  };

  return (
    <Frame title={t(`packs.${pack.id}.name`)} text={text}>
      {demoCount !== null ? (
        <div id="adbox">{t('modal.adPlaceholder')}<b id="adc">{demoCount}</b></div>
      ) : (
        <>
          <button className="go" id="mGo" autoFocus disabled={disabled} onClick={ad ? watchAd : purchase}>
            {ad ? t('modal.adWatch') : t('modal.buy', { price })}
          </button>
          <button className="sub2" id="mNo" onClick={() => { SE.tap(); onClose(); }}>{t('modal.cancel')}</button>
        </>
      )}
    </Frame>
  );
}

export function Toast({ text }: { text: string | null }) {
  return <div id="toast" className={text ? undefined : 'hide'} role="status" aria-live="polite">{text}</div>;
}
