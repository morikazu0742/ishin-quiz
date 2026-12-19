"""BGM の音源をアプリ用に仕込む。

  python3 scripts/bgm.py find 原曲.mp3 --before 167
      アウトロ直前までで、繋ぎ目が目立たないループ位置の候補を出す
  python3 scripts/bgm.py bake 原曲.mp3 src/assets/bgm/tender.bin --end 163.956 --lag 96 --gain -5

bake は ループ終点の手前を始点の手前とクロスフェードしてから終点で切る（AudioBufferSourceNode の
loop で終点→始点へ飛んでも音がつながる）。Opus にしたあと XOR を掛けて、APK を開いても
そのまま再生できるファイルにならないようにする。鍵は src/lib/bgm.ts の KEY と同じ。
"""
import argparse, subprocess, numpy as np

KEY = b'yomi-no-hone-soudan'
SR = 48000


def load(path, sr, ch):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', path, '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch)


def find(a, before):
    sr, hop, win = 11025, 256, 1024
    x = a[:, 0]
    n = (len(x) - win) // hop
    S = np.abs(np.fft.rfft(x[np.arange(win)[None] + hop * np.arange(n)[:, None]] * np.hanning(win), axis=1))
    edges = np.unique(np.geomspace(2, S.shape[1] - 1, 48).astype(int))
    F = np.log1p(10 * np.stack([S[:, edges[i]:edges[i + 1]].sum(1) for i in range(len(edges) - 1)], 1))
    fps, W = sr / hop, int(6 * sr / hop)

    def seg(i):
        v = F[i - W:i].ravel()
        v = v - v.mean()
        return v / (np.linalg.norm(v) + 1e-9)

    starts = np.arange(int(8 * fps), int((before - 40) * fps))
    SF = np.stack([seg(i) for i in starts])
    out = []
    for e in range(int((before - 45) * fps), int((before - 0.3) * fps), 2):
        c = np.where(starts < e - 20 * fps, SF @ seg(e), -1)
        j = int(c.argmax())
        out.append((float(c[j]), e / fps, starts[j] / fps))
    for c, e, s in sorted(out, reverse=True)[:8]:
        print(f'score {c:.3f}  end {e:.3f}  lag {e - s:.3f}')


def bake(a, dst, end, lag, xf, gain):
    e, L, X = round(end * SR), round(lag * SR), round(xf * SR)
    out = a[:e].copy()
    t = np.linspace(0, 1, X, endpoint=False)[:, None] * np.pi / 2
    out[e - X:e] = a[e - X:e] * np.cos(t) + a[e - L - X:e - L] * np.sin(t)
    out *= 10 ** (gain / 20)
    ogg = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                          '-c:a', 'libopus', '-b:a', '96k', '-f', 'ogg', '-'],
                         input=out.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    k = np.frombuffer((KEY * (len(ogg) // len(KEY) + 1))[:len(ogg)], np.uint8)
    open(dst, 'wb').write((np.frombuffer(ogg, np.uint8) ^ k).tobytes())
    print(f'{dst}: loopStart {(e - L) / SR:.4f}s  {len(ogg) / 1e6:.2f} MB')


p = argparse.ArgumentParser()
p.add_argument('cmd', choices=['find', 'bake'])
p.add_argument('src')
p.add_argument('dst', nargs='?')
p.add_argument('--before', type=float, help='アウトロが始まる秒')
p.add_argument('--end', type=float)
p.add_argument('--lag', type=float, help='ループ1周の長さ（秒）')
p.add_argument('--xf', type=float, default=1.25, help='クロスフェードの秒（2拍くらい）')
p.add_argument('--gain', type=float, default=0, help='音量の調整 dB（-18 LUFS くらいにそろえる）')
o = p.parse_args()
if o.cmd == 'find':
    find(load(o.src, 11025, 1), o.before)
else:
    bake(load(o.src, SR, 2), o.dst, o.end, o.lag, o.xf, o.gain)
