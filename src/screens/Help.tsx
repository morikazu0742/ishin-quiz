import { BackIcon } from '../components/icons';

export function Help({ onBack }: { onBack: () => void }) {
  return (
    <section id="help">
      <div className="ph">
        <button className="ib" id="helpBack" aria-label="戻る" onClick={onBack}><BackIcon /></button>
        <h2>遊び方</h2>
      </div>
      <div className="card">
        <h3>基本の流れ</h3>
        <ol>
          <li>2人の名前を入れて、パックと問題数を選んで「はじめる」</li>
          <li>出題された人は、自分の答えを相手に見せずにこっそり選ぶ</li>
          <li>スマホを相手に渡して「受け取った！」を押す</li>
          <li>相手は、さっきの人がどれを選んだか予想する</li>
          <li>答えを交代しながら進めて、最後に「以心伝心度」を発表</li>
        </ol>
      </div>
      <div className="card">
        <h3>パック</h3>
        <ul>
          <li><b>基本パック</b>：最初から遊べる気軽な40問</li>
          <li><b>思い出パック</b>：短い広告を見ると解放されます</li>
          <li><b>本音・もしもパック</b>：近日公開予定です</li>
        </ul>
      </div>
      <div className="card">
        <h3>ちょっとしたコツ</h3>
        <ul>
          <li>答えを選ぶときは、画面が見えないように少し離れて</li>
          <li>はずれたら「なんでそれ？」と話すのがいちばん楽しいところ</li>
          <li>途中でやめるときは、画面右上の「やめる」か戻るボタンを2回</li>
        </ul>
      </div>
    </section>
  );
}
