"""主人公ヨミ（4頭身）のスプライトシートを作る
  python3 scripts/yomi-sprite.py --from resources/yomi/design.png  # デザイン画（4ポーズ）→ resources/yomi/poses.png
  python3 scripts/yomi-sprite.py                                    # poses.png → src/assets/yomi.png
コマの並びは chars.png と同じ（待機6/よろこび4/がっかり4/手をふる4/掲げる1）。
ポーズは デザインの 1=待機（ポケットに手）, 2=よろこび（あごに手）, 3=がっかり（腕組み）, 4=手をふる（札を見せる）。"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).parent.parent
POSES = root / 'resources/yomi/poses.png'
W, H = 48, 80


def extract(src):
    """デザイン画（透過PNG、4人横並び）から1人ずつ切り出し、相談者と並ぶ大きさ（高さ80マス）に縮める"""
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im)
    solid = a[..., 3] > 128
    body = solid[: int(im.height * .9)]
    cols = body.any(0)
    segs, start = [], None
    for x, v in enumerate(list(cols) + [False]):
        if v and start is None:
            start = x
        elif not v and start is not None:
            if x - start > im.width // 20:
                segs.append((start, x))
            start = None
    rows = np.where(body.any(1))[0]
    y0, y1 = rows.min(), rows.max() + 1
    k = H / (y1 - y0)
    out = Image.new('RGBA', (W * len(segs), H))
    for n, (x0, x1) in enumerate(segs):
        crop = np.asarray(im.crop((x0, y0, x1, y1))).astype(float)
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
    pose = [src.crop((n * W, 0, (n + 1) * W, H)) for n in range(4)]
    idle, joy, sad, wave = pose
    # 息をするように上半身だけ1マス沈む
    breath = shift(idle, 1, (0, 62))
    frames = [
        idle, idle, breath, breath, breath, idle,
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
