"""相談シーンの背景（路地裏の相談屋「聞き屋」の店内・夜、バーのような造り）のドット絵を作る: python3 scripts/room-sprite.py → src/assets/room.png
キャラはカウンターの奥に立つので、下の帯（カウンター）は画面側でキャラの上に重ねる → room-front.png"""
import importlib.util
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

here = Path(__file__).parent
spec = importlib.util.spec_from_file_location('chars_sprite', here / 'chars-sprite.py')
cs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cs)
RAMPS, INK, rgb = cs.RAMPS, cs.INK, cs.rgb

W, H = 128, 72
COUNTER = 50


def canvas():
    return np.zeros((H, W, 4), np.uint8)


def px(img, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        img[y, x] = (*rgb(INK if c == 'K' else RAMPS[c[:-1]][int(c[-1])]), 255)


def rect(img, x0, y0, x1, y1, c):
    for y in range(y0, y1):
        for x in range(x0, x1):
            px(img, x, y, c)


def frame(img, x0, y0, x1, y1):
    for x in range(x0, x1):
        px(img, x, y0, 'K'); px(img, x, y1 - 1, 'K')
    for y in range(y0, y1):
        px(img, x0, y, 'K'); px(img, x1 - 1, y, 'K')


back = canvas()
# 奥の壁（暗いれんが）と、灯りの届くところだけ暖色
for y in range(H):
    for x in range(W):
        row = y // 4
        brick = (y % 4 == 3) or ((x + (row % 2) * 4) % 8 == 7)
        d = min(math.hypot((x - 30) / 34, (y - 18) / 30), math.hypot((x - 92) / 34, (y - 18) / 30))
        base = 'brown' if d < .9 else 'choco'
        px(back, x, y, f'{base}{3 if brick else 2}')
# 酒棚（左＝ヨミの後ろ）
for sy in (20, 34):
    rect(back, 4, sy, 60, sy + 2, 'choco1')
    rect(back, 4, sy + 2, 60, sy + 3, 'K')
    for k, x in enumerate(range(6, 58, 5)):
        c = ('forest', 'brown', 'gold', 'red', 'cyan', 'forest', 'orange', 'choco')[(k + sy) % 8]
        h = 7 + (k * 3 + sy) % 4
        rect(back, x + 1, sy - h, x + 3, sy - h + 3, f'{c}3')
        rect(back, x, sy - h + 3, x + 4, sy, f'{c}2')
        rect(back, x, sy - h + 3, x + 1, sy, f'{c}0')
        px(back, x + 1, sy - h + 5, 'white1')
# 壁の小さな額（右）
rect(back, 92, 12, 112, 28, 'char2')
rect(back, 94, 14, 110, 26, 'gold2')
for x in range(95, 109):
    px(back, x, 20 + (x % 5 == 0), 'orange2')
frame(back, 91, 11, 113, 29)
# 吊りランプ
for lx in (30, 76):
    rect(back, lx, 0, lx + 1, 8, 'K')
    for y in range(8, 13):
        rw = 1 + (y - 8)
        for x in range(lx - rw, lx + rw + 1):
            px(back, x, y, 'gold0' if abs(x - lx) < rw else 'orange1')
    rect(back, lx - 5, 13, lx + 6, 14, 'K')
# 床（相談者側）
rect(back, 0, 60, W, H, 'choco2')
for x in range(0, W, 12):
    rect(back, x, 60, x + 1, H, 'choco3')
rect(back, 0, 60, W, 61, 'K')

front = canvas()
# カウンター（ヨミ側だけ。相談者はカウンターの前に立つ）
CW = 78
rect(front, 0, COUNTER, CW, H, 'choco1')
rect(front, 0, COUNTER, CW, COUNTER + 3, 'brown1')
rect(front, 0, COUNTER, CW, COUNTER + 1, 'brown0')
rect(front, 0, COUNTER + 3, CW, COUNTER + 4, 'K')
rect(front, CW, COUNTER, CW + 1, H, 'K')
for x in range(8, CW, 16):
    rect(front, x, COUNTER + 4, x + 1, H, 'choco3')
# グラス2つと帳面
for tx in (52, 66):
    rect(front, tx, COUNTER - 5, tx + 4, COUNTER, 'white1')
    rect(front, tx, COUNTER - 3, tx + 4, COUNTER, 'gold1')
    frame(front, tx - 1, COUNTER - 6, tx + 5, COUNTER + 1)
rect(front, 30, COUNTER - 2, 44, COUNTER, 'white1')
rect(front, 30, COUNTER - 2, 37, COUNTER, 'white0')
frame(front, 29, COUNTER - 3, 45, COUNTER + 1)
rect(front, 36, COUNTER - 3, 38, COUNTER, 'red1')

dest = Path(sys.argv[1] if len(sys.argv) > 1 else here.parent / 'src/assets')
Image.fromarray(back).save(dest / 'room.png')
Image.fromarray(front).save(dest / 'room-front.png')
print(dest)
