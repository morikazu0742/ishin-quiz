"""アプリアイコン（ヨミの顔＋吹き出し）をドット絵で作る: python3 scripts/icon-sprite.py
yomi.png（sprites.py で作る）から顔を切り出し、resources/ 以下の各サイズを書き出す。"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

here = Path(__file__).parent
root = here.parent
INK = (26, 20, 24, 255)
WHITE = (255, 255, 255, 255)
BG = (45, 74, 57, 255)

# アダプティブアイコンの前景は 108dp。1dp = 1 マスで描き、丸く切られても欠けない中央 66dp に収める
N = 108


def foreground():
    """白い吹き出しの中にヨミの顔。吹き出しは本体としっぽを1つの形にしてから縁取る"""
    shape = Image.new('L', (N, N))
    d = ImageDraw.Draw(shape)
    d.rounded_rectangle((26, 26, 82, 74), radius=13, fill=255)
    d.polygon([(38, 72), (34, 82), (50, 72)], fill=255)
    edge = shape.filter(ImageFilter.MaxFilter(5))
    img = Image.new('RGBA', (N, N))
    img.paste(INK, (0, 0), edge)
    img.paste(WHITE, (0, 0), shape)
    a = np.asarray(Image.open(root / 'src/assets/yomi.png').crop((0, 0, 64, 124)))
    ys, xs = np.nonzero(a[..., 3])
    top = ys.min()
    head = xs[ys < top + 26]
    cx = (head.min() + head.max()) // 2
    face = Image.fromarray(a).crop((cx - 21, top - 1, cx + 21, top + 41))
    # 吹き出しからはみ出す肩は切る
    clip = Image.new('L', (N, N))
    clip.paste(shape.crop((33, 28, 75, 70)), (0, 0))
    img.paste(face, (33, 28), Image.fromarray(np.minimum(np.asarray(face)[..., 3], np.asarray(clip.crop((0, 0, 42, 42))))))
    return img


def full(fg):
    out = Image.new('RGBA', (N, N), BG)
    out.alpha_composite(fg)
    return out


fg = foreground()
res = root / 'resources/android/res'
for name, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    d = res / f'mipmap-{name}'
    fg.resize((int(N * k), int(N * k)), Image.NEAREST).save(d / 'ic_launcher_foreground.png')
    # 旧来のアイコンは見える範囲（中央 72dp）を角丸の四角と丸で切り抜く
    big = full(fg).crop((18, 18, 90, 90)).resize((72 * 4, 72 * 4), Image.NEAREST)
    size = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}[name]
    small = big.resize((size, size), Image.LANCZOS)
    for fname, shape in (('ic_launcher.png', 'rect'), ('ic_launcher_round.png', 'round')):
        mask = Image.new('L', (size, size))
        md = ImageDraw.Draw(mask)
        (md.rounded_rectangle if shape == 'rect' else md.ellipse)((0, 0, size - 1, size - 1), **({'radius': size // 6} if shape == 'rect' else {}), fill=255)
        o = Image.new('RGBA', (size, size))
        o.paste(small, (0, 0), mask)
        o.save(d / fname)
# ストア用は四角いまま（角丸は Play が付ける）
full(fg).crop((22, 22, 86, 86)).resize((512, 512), Image.NEAREST).save(root / 'resources/playstore-icon-512.png')
print('icons written')
