"""トゥルースヒアリングの素材を取り込む。元絵はマゼンタ背景の拡大ドット絵。
  python3 scripts/hearing-assets.py think 元絵.jpg     # ヨミの考え中4コマ（2576×1449, 256×144ドット）→ src/assets/yomi-think.png
  python3 scripts/hearing-assets.py bubble 元絵.jpg    # 吹き出しボタン（上=通常・下=金, 128×96ドット）→ src/assets/bubble-opt(-gold).png"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).parent.parent / 'src/assets'


def reduce(src, w, h):
    """各ドットの中央付近の色の中央値を取り、マゼンタを透明にする"""
    a = np.asarray(Image.open(src).convert('RGB')).astype(int)
    sx, sy = a.shape[1] / w, a.shape[0] / h
    r = max(1, int(min(sx, sy) * .3))
    out = np.zeros((h, w, 4), np.uint8)
    for j in range(h):
        cy = int((j + .5) * sy)
        for i in range(w):
            cx = int((i + .5) * sx)
            p = np.median(a[cy - r:cy + r + 1, cx - r:cx + r + 1].reshape(-1, 3), 0)
            if not (p[0] > 170 and p[2] > 170 and p[1] < 110):
                out[j, i] = (*p.astype(np.uint8), 255)
    return out


def think(src):
    a = reduce(src, 256, 144)
    p = a[..., :3].astype(int)
    # 髪のふちに残るマゼンタのにじみ
    a[(p[..., 0] - p[..., 1] > 40) & (p[..., 2] - p[..., 1] > 40)] = 0
    cols = a[..., 3].any(0)
    edges = np.flatnonzero(np.diff(np.r_[0, cols.astype(int), 0]))
    runs = list(zip(edges[::2], edges[1::2]))
    assert len(runs) == 4, runs
    top = np.flatnonzero(a[..., 3].any(1)).min()
    w = max(e - s for s, e in runs) + 2
    sheet = np.zeros((a.shape[0] - top, w * 4, 4), np.uint8)
    for k, (s, e) in enumerate(runs):
        x = k * w + (w - (e - s)) // 2
        sheet[:, x:x + e - s] = a[top:, s:e]
    Image.fromarray(sheet).save(OUT / 'yomi-think.png')


def bubble(src):
    img = Image.fromarray(reduce(src, 128, 96))
    rows = np.asarray(img)[..., 3].any(1)
    edges = np.flatnonzero(np.diff(np.r_[0, rows.astype(int), 0]))
    for name, (y0, y1) in zip(['bubble-opt', 'bubble-opt-gold'], zip(edges[::2], edges[1::2])):
        part = img.crop((0, y0, 128, y1))
        part.crop(part.getbbox()).save(OUT / f'{name}.png')


{'think': think, 'bubble': bubble}[sys.argv[1]](sys.argv[2])
