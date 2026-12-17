import { GearIcon, HelpIcon, Hero } from '../components/icons';
import { PACKS, type Pack } from '../data/packs';
import { IAP_ENABLED } from '../lib/native';

const LENGTHS = [6, 10, 16];

interface Props {
  names: [string, string];
  onNames: (n: [string, string]) => void;
  sel: string;
  own: (p: Pack) => boolean;
  prices: Record<string, string>;
  onPack: (p: Pack) => void;
  showRestore: boolean;
  onRestore: () => void;
  len: number;
  onLen: (n: number) => void;
  onStart: () => void;
  onHelp: () => void;
  onSettings: () => void;
}

function PackTag({ p, owned, price }: { p: Pack; owned: boolean; price?: string }) {
  if (owned) return p.lock === 'free' ? null : <span className="tag">解放済み</span>;
  if (p.lock === 'ad') return <span className="tag ad">広告を見て解放</span>;
  if (IAP_ENABLED) return <span className="tag paid">{price}</span>;
  return <span className="tag">近日公開</span>;
}

export function Title(p: Props) {
  return (
    <section id="title">
      <div className="tbar">
        <button className="ib" id="toHelp" aria-label="遊び方" onClick={p.onHelp}><HelpIcon /></button>
        <button className="ib" id="toSet" aria-label="設定" onClick={p.onSettings}><GearIcon /></button>
      </div>
      <Hero />
      <h1>以心伝心クイズ</h1>
      <p className="sub">相手の答え、ちゃんと分かってる？</p>
      <div className="card">
        <div className="names">
          <label>プレイヤー1<input id="na" value={p.names[0]} maxLength={8} onChange={(e) => p.onNames([e.target.value, p.names[1]])} /></label>
          <label>プレイヤー2<input id="nb" value={p.names[1]} maxLength={8} onChange={(e) => p.onNames([p.names[0], e.target.value])} /></label>
        </div>
        <p className="lab">パックを選ぶ</p>
        <div className="packs" id="packs">
          {PACKS.map((pk) => (
            <button key={pk.id} className="pk" aria-pressed={pk.id === p.sel} onClick={() => p.onPack(pk)}>
              <b>{pk.name}</b>
              <small>{pk.d}</small>
              <PackTag p={pk} owned={p.own(pk)} price={p.prices[pk.id] ?? pk.price} />
            </button>
          ))}
        </div>
        <button className="sub2" id="restore" hidden={!p.showRestore} onClick={p.onRestore} style={{ margin: '-8px 0 8px', minHeight: 40, fontSize: 13 }}>購入を復元</button>
        <p className="lab">問題数</p>
        <div className="seg" id="len">
          {LENGTHS.map((n) => (
            <button key={n} aria-pressed={n === p.len} onClick={() => p.onLen(n)}>{`${n}問`}</button>
          ))}
        </div>
        <button className="go" id="start" onClick={p.onStart}>はじめる</button>
        <ol className="how">
          <li>出題された人は、自分の答えをこっそり選ぶ</li>
          <li>スマホを渡して、相手がその答えを予想</li>
          <li>交代しながら進めて、最後に以心伝心度を発表</li>
        </ol>
      </div>
    </section>
  );
}
