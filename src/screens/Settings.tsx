import { BackIcon } from '../components/icons';
import type { Theme } from '../lib/storage';

const THEMES: [Theme, string][] = [['auto', '自動'], ['light', 'ライト'], ['dark', 'ダーク']];
const MAIL = 'morifantasy.lab@gmail.com';
const MAIL_SUBJECT = encodeURIComponent('以心伝心クイズについて');

interface Props {
  muted: boolean;
  onToggleSound: () => void;
  theme: Theme;
  onTheme: (t: Theme) => void;
  version: string;
  onHelp: () => void;
  onBack: () => void;
}

export function Settings(p: Props) {
  return (
    <section id="set">
      <div className="ph">
        <button className="ib" id="setBack" aria-label="戻る" onClick={p.onBack}><BackIcon /></button>
        <h2>設定</h2>
      </div>
      <div className="card rows">
        <div className="row">
          <div><b>効果音</b><small>正解・不正解などの音</small></div>
          <button className="sw" id="snd" role="switch" aria-checked={!p.muted} aria-label="効果音" onClick={p.onToggleSound} />
        </div>
        <div className="row">
          <div><b>テーマ</b></div>
          <div className="seg" id="theme">
            {THEMES.map(([t, label]) => (
              <button key={t} aria-pressed={t === p.theme} onClick={() => p.onTheme(t)}>{label}</button>
            ))}
          </div>
        </div>
        <button className="row" id="setHelp" onClick={p.onHelp}><div><b>遊び方</b></div></button>
      </div>
      <div className="card rows" style={{ marginTop: 14 }}>
        <a className="row" href="https://morikazu0742.github.io/ishin-quiz/privacy.html" target="_blank" rel="noopener"><div><b>プライバシーポリシー</b></div></a>
        <a className="row" href={`mailto:${MAIL}?subject=${MAIL_SUBJECT}`}><div><b>お問い合わせ</b><small>{MAIL}</small></div></a>
      </div>
      <p className="ver" id="ver">{`バージョン ${p.version}`}</p>
    </section>
  );
}
