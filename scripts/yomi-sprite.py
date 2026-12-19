"""主人公ヨミ（4頭身）のスプライトシートを作る
  python3 scripts/yomi-sprite.py --from resources/yomi/design.png  # デザイン画（5ポーズ）→ resources/yomi/poses.png
  python3 scripts/yomi-sprite.py                                    # poses.png → src/assets/yomi.png
コマの並びは chars.png と同じ（待機6/よろこび4/がっかり4/手をふる4/掲げる1）。
ポーズは デザインの 1=待機, 2=まばたき, 3=よろこび, 4=がっかり, 5=手をふる。"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).parent.parent
POSES = root / 'resources/yomi/poses.png'
W, H = 48, 80


def figures(solid, step=8):
    """隣のポーズと列が重なっても分けられるよう、つながった塊ごとに1人として切り出す"""
    h, w = solid.shape
    low = solid[: h - h % step, : w - w % step].reshape(h // step, step, w // step, step).any((1, 3))
    label = np.zeros(low.shape, int)
    n = 0
    for sy, sx in zip(*np.nonzero(low)):
        if label[sy, sx]:
            continue
        n += 1
        stack = [(sy, sx)]
        label[sy, sx] = n
        while stack:
            y, x = stack.pop()
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < low.shape[0] and 0 <= nx < low.shape[1] and low[ny, nx] and not label[ny, nx]:
                    label[ny, nx] = n
                    stack.append((ny, nx))
    sizes = np.bincount(label.ravel())[1:]
    keep = [i + 1 for i in np.nonzero(sizes > sizes.max() * .2)[0]]
    keep.sort(key=lambda i: np.nonzero(label == i)[1].min())
    # 髪先などの離れた小さな塊は、いちばん近い人に付ける
    centers = [np.nonzero(label == i)[1].mean() for i in keep]
    for i in range(1, n + 1):
        if i not in keep:
            label[label == i] = keep[int(np.argmin([abs(np.nonzero(label == i)[1].mean() - c) for c in centers]))]
    full = np.zeros((h, w), int)
    full[: label.shape[0] * step, : label.shape[1] * step] = label.repeat(step, 0).repeat(step, 1)
    return [solid & (full == i) for i in keep]


def extract(src):
    """デザイン画（透過PNG、5ポーズ横並び）から1人ずつ切り出し、相談者と並ぶ大きさ（高さ80マス）に縮める"""
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im)
    solid = a[..., 3] > 128
    solid[int(im.height * .9):] = False
    figs = figures(solid)
    rows = np.where(solid.any(1))[0]
    y0, y1 = rows.min(), rows.max() + 1
    k = H / (y1 - y0)
    out = Image.new('RGBA', (W * len(figs), H))
    for n, mask in enumerate(figs):
        cols = np.where(mask.any(0))[0]
        x0, x1 = cols.min(), cols.max() + 1
        crop = np.where(mask[..., None], a, 0)[y0:y1, x0:x1].astype(float)
        crop[..., :3] *= crop[..., 3:4] / 255
        small = np.asarray(Image.fromarray(crop.astype(np.uint8), 'RGBA').resize((round((x1 - x0) * k), H), Image.BOX)).astype(float)
        alpha = small[..., 3:4]
        small[..., :3] = np.where(alpha > 0, small[..., :3] * 255 / np.maximum(alpha, 1), 0)
        small[..., 3] = np.where(small[..., 3] > 110, 255, 0)
        fig = Image.fromarray(small.astype(np.uint8), 'RGBA')
        out.alpha_composite(fig, (n * W + (W - fig.width) // 2, 0))
    # 縮めたときの中間色を減らしてドット絵らしくする
    rgb = out.convert('RGB').quantize(colors=40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
    rgb.putalpha(out.getchannel('A'))
    rgb.save(POSES)
    print(POSES)


GOLD = [(255, 246, 194), (255, 216, 74)]
TEAR = (90, 168, 240)


def shift(img, dy, rows=None):
    a = np.asarray(img).copy()
    top, bottom = rows or (0, H)
    part = a[top:bottom].copy()
    a[top:bottom] = 0
    lo, hi = max(0, top + dy), min(H, bottom + dy)
    a[lo:hi] = part[lo - top - dy: hi - top - dy]
    return Image.fromarray(a)


def dots(img, pts, color):
    a = np.asarray(img).copy()
    for x, y in pts:
        if 0 <= x < W and 0 <= y < H:
            a[y, x] = (*color, 255)
    return Image.fromarray(a)


def sparkle(img, off):
    for sx, sy in ((40, 10 + off), (7, 6 - off)):
        img = dots(img, [(sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)], GOLD[1])
        img = dots(img, [(sx, sy)], GOLD[0])
    return img


def gloom(img, off):
    return dots(img, [(x, y) for x in (16, 20, 28, 32) for y in range(1 + off + x % 3, 4 + off + x % 3)], TEAR)


def sheet():
    src = Image.open(POSES).convert('RGBA')
    idle, blink, joy, sad, wave = [src.crop((n * W, 0, (n + 1) * W, H)) for n in range(5)]
    # 息をするように上半身だけ1マス沈む
    breath = shift(idle, 1, (0, 62))
    frames = [
        idle, breath, breath, blink, idle, idle,
        joy, sparkle(shift(joy, -1), 0), sparkle(shift(joy, -1), 1), sparkle(joy, 0),
        gloom(sad, 0), gloom(shift(sad, 1, (0, 62)), 1), gloom(shift(sad, 1, (0, 62)), 2), gloom(sad, 1),
        wave, shift(wave, -1), wave, shift(wave, -1),
        wave,
    ]
    out = Image.new('RGBA', (W * len(frames), H))
    for n, f in enumerate(frames):
        out.alpha_composite(f, (n * W, 0))
    return out


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--from':
        extract(sys.argv[2])
    dest = root / 'src/assets/yomi.png'
    sheet().save(dest)
    print(dest)
