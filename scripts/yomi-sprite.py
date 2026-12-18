"""主人公ヨミ（4頭身）のスプライトシートを作る: python3 scripts/yomi-sprite.py → src/assets/yomi.png
相談者（2頭身）と同じパレット・光源・縁取りで、コマの並びも chars.png と同じ（待機6/よろこび4/がっかり4/手をふる4/掲げる1）。
相談者のほうを向く斜め右向き。"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image

here = Path(__file__).parent
spec = importlib.util.spec_from_file_location('chars_sprite', here / 'chars-sprite.py')
cs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cs)
cs.W, cs.H = W, H = 48, 72
Frame, sphere, cyl, ell = cs.Frame, cs.sphere, cs.cyl, cs.ell

HX, HY, RX, RY = 23, 11, 8.2, 8.8
TOP = 22


def build(dy=0, head=(0, 0), arm='down', face='idle', extras=()):
    f = Frame()
    hx, hy = HX + head[0], HY + head[1] + dy
    top = TOP + dy
    # 脚と靴（つま先は右）
    for x0 in (17, 24):
        f.area(lambda x, y: x0 <= x - .5 < x0 + 4 and top + 30 <= y - .5 < 68, 'black', 2, 'leg', lambda x, y: cyl((x - x0) / 4))
        f.area(lambda x, y: x0 - 1 <= x - .5 < x0 + 6 and 68 <= y - .5 < 70, 'shoe', 3, 'shoe', lambda x, y: 1 if y - .5 < 69 else 2)
    # ロングコート（裾が少し広がる）と、前の開きから見える黒のタートルネック
    def coat(x, y):
        d = y - top
        if d < 0 or d > 32:
            return False
        half = 6.6 + min(d, 3) * .4 - max(0, min(d, 13) - 5) * .12 + max(0, d - 13) * .14
        return abs(x - 23.5) < half - (d < 1) * 2
    f.area(coat, 'forest', 4, 'coat', lambda x, y: min(3, cyl((x - 15) / 18) + (y - top > 29)))
    # 前の開き: 胸元は黒のタートルネック、腰から下は打ち合わせの線
    for d in range(0, 33):
        y = top + d
        if d < 14:
            w = 2.4 - d * .12
            for x in range(int(round(25 - w)), int(round(25 + w)) + 1):
                f.tint(x, y, 'black', 1 if x < 25 else 2)
            f.tint(int(round(25 - w)) - 1, y, 'forest', 0)
        else:
            f.tint(25, y, 'forest', 3)
    for d in (17, 23):
        f.tint(23, top + d, 'char', 1)
    # 首とタートルネックの襟
    f.area(lambda x, y: 21 <= x - .5 < 27 and hy + 6 <= y - .5 < top + 2, 'black', 5, 'collar', lambda x, y: 1 if x - .5 < 24 else 2)
    # 腕
    A = {
        'down': ((17, top + 3), (16, top + 18), (30, top + 3), (31, top + 18)),
        'pocket': ((17, top + 3), (16, top + 18), (30, top + 3), (30, top + 17)),
        'chin': ((17, top + 3), (16, top + 18), (30, top + 3), (31, top - 4)),
        'brow': ((17, top + 3), (16, top + 18), (30, top + 3), (28, hy - 1 - top + top)),
        'wave1': ((17, top + 3), (16, top + 18), (30, top + 3), (38, top - 8)),
        'wave2': ((17, top + 3), (16, top + 18), (30, top + 3), (40, top - 5)),
        'hold': ((17, top + 3), (14, hy - 9), (30, top + 3), (33, hy - 9)),
    }[arm]
    for a, b in ((A[0], A[1]), (A[2], A[3])):
        f.limb(a, b, 'forest', 7, 'arm', w=4)
        f.ellipse(b[0] + .5, b[1] + 1.5, 2.3, 2.3, 'skin', 15 if arm == 'hold' else 8, 'hand')
    # 後ろで結んだ髪（頭の後ろ＝左に出る）
    f.ellipse(hx - 8.6, hy + 2.5, 2.2, 3.8, 'black', 3, 'tail')
    f.dot(int(hx - 7), int(hy + 1), 'red2')
    # 頭。斜め右を向くので、顔は右寄り・光の当たる額だけ明るい
    def head_lvl(x, y):
        u, v = (x - hx) / RX, (y - hy) / RY
        r = u * u + v * v
        return 0 if (u < .1 and v < -.2 and r < .45) else 2 if r > .72 and (u > .25 or v > .45) else 1
    f.area(lambda x, y: ell(x - hx, y - hy, RX, RY) <= 1, 'skin', 10, 'head', head_lvl)
    f.area(lambda x, y: ell(x - hx - 1.2, y - hy - 1.5, RX, RY - .8) <= 1 and y > hy + 1, 'skin', 10, 'head', head_lvl)
    f.ellipse(hx - 2.6, hy + 1.8, 1.7, 2.2, 'skin', 12, 'ear')
    # 髪: 後頭部は厚く、前髪は右へ流して額を少し見せる
    def hair(x, y):
        u, v = x - hx, y - hy
        if ell(u + .4, v + .6, RX + 1.1, RY + 1) > 1:
            return False
        if u < -3.6 and v < 4.5:
            return True
        return v < -3.2 - max(0, u + 1) * .3
    f.area(hair, 'black', 11, 'hair', lambda x, y: sphere((x - hx) / (RX + 1) * .9, (y - hy) / (RY + 1) * .9))
    # イヤーカフ
    f.dot(int(hx - 4), int(hy + 1), 'silver0')
    f.dot(int(hx - 4), int(hy + 2), 'silver2')
    face_dots(f, int(hx), int(hy), face)
    for e in extras:
        e(f, int(hx), int(hy))
    return f


def face_dots(f, cx, cy, face):
    ey = cy + 1
    for k, ox in enumerate((cx, cx + 5)):
        # 眉は細く、目は目尻の上がった切れ長
        by = ey - 3 - (face == 'joy')
        for dx in range(-1, 2):
            f.dot(ox + dx, by - (dx == 1 and face != 'sad'), 'black1')
        if face in ('blink', 'joy'):
            f.dot(ox - 1, ey, 'K'); f.dot(ox, ey + (face == 'joy'), 'K'); f.dot(ox + 1, ey, 'K')
        elif face == 'sad':
            f.dot(ox - 1, ey, 'K'); f.dot(ox, ey + 1, 'K'); f.dot(ox + 1, ey + 1, 'K')
        else:
            f.dot(ox - 1, ey, 'K'); f.dot(ox, ey - 1, 'K'); f.dot(ox + 1, ey - 1, 'K'); f.dot(ox + 2, ey - 2, 'K')
            f.dot(ox, ey, 'K'); f.dot(ox + 1, ey, 'forest1')
    f.dot(cx + 3, ey + 3, 'skin2')
    my = ey + 5
    if face == 'joy':
        for x in range(cx + 1, cx + 5):
            f.dot(x, my, 'K')
        f.dot(cx + 2, my + 1, 'red1'); f.dot(cx + 3, my + 1, 'red1'); f.dot(cx + 1, my + 1, 'K'); f.dot(cx + 4, my + 1, 'K'); f.dot(cx + 5, my - 1, 'K')
    elif face == 'sad':
        f.dot(cx + 1, my + 1, 'K'); f.dot(cx + 2, my, 'K'); f.dot(cx + 3, my, 'K'); f.dot(cx + 4, my + 1, 'K')
    else:
        # 片側だけ上がる余裕の笑み
        f.dot(cx + 1, my, 'K'); f.dot(cx + 2, my, 'K'); f.dot(cx + 3, my, 'K'); f.dot(cx + 4, my - 1, 'K')


def sparkle(off):
    def g(f, cx, cy):
        for sx, sy in ((cx + 15, cy - 6 + off), (cx - 13, cy - 9 - off)):
            for d in (-1, 1):
                f.dot(sx + d, sy, 'gold1'); f.dot(sx, sy + d, 'gold1')
            f.dot(sx, sy, 'gold0')
    return g


def gloom(off):
    def g(f, cx, cy):
        for x in (cx - 5, cx - 1, cx + 3, cx + 7):
            for y in range(cy - 14 + off + x % 3, cy - 11 + off + x % 3):
                f.dot(x, y, 'tear2')
    return g


# chars.png と同じ並び。styles.css の @keyframes chibi* がそのまま使える
POSES = [
    dict(), dict(), dict(dy=1), dict(dy=1, face='blink'), dict(dy=1), dict(),
    dict(arm='chin', face='joy'), dict(arm='chin', face='joy', extras=(sparkle(0),)), dict(arm='chin', face='joy', extras=(sparkle(1),)), dict(arm='chin', extras=(sparkle(0),)),
    dict(arm='brow', head=(0, 1), face='sad', extras=(gloom(0),)), dict(arm='brow', head=(0, 2), face='sad', extras=(gloom(1),)),
    dict(arm='brow', head=(0, 2), dy=1, face='sad', extras=(gloom(2),)), dict(arm='brow', head=(0, 1), dy=1, face='sad', extras=(gloom(1),)),
    dict(arm='wave1'), dict(arm='wave2'), dict(arm='wave1'), dict(arm='wave2'),
    dict(arm='hold', face='joy'),
]

if __name__ == '__main__':
    dest = Path(sys.argv[1] if len(sys.argv) > 1 else here.parent / 'src/assets/yomi.png')
    out = np.zeros((H, W * len(POSES), 4), np.uint8)
    for c, p in enumerate(POSES):
        out[:, c * W:(c + 1) * W] = build(**p).render()
    Image.fromarray(out).save(dest)
    print(dest)
