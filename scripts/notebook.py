"""相談相手選択の帳面素材を作る。

  python3 scripts/notebook.py book 閉じた手帳.jpg めくり1.jpg めくり2.jpg
      マゼンタ背景のドット絵手帳を元のマス目（96×128）に戻し、3コマ横並びの src/assets/notebook.png にする
  python3 scripts/notebook.py sketch 似顔絵.png <charId>
      鉛筆画（白い紙、または灰色の紙＋白いふち）から線だけを抜き、src/assets/sketch/<charId>.webp にする
  python3 scripts/notebook.py font [フォントのあるフォルダ]
      鉛筆書き（Zen Kurenaido）とハンコ（Klee One）のフォントを、各言語の名前・肩書き・帳面の文言だけに絞って woff2 にする
      元の TTF は google/fonts の ofl/zenkurenaido と ofl/kleeone
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'src' / 'assets'
GRID = 96


def native(path: str) -> Image.Image:
    a = np.array(Image.open(path).convert('RGB'))
    h, w = a.shape[:2]
    s = w / GRID
    out = np.zeros((round(h / s), GRID, 4), np.uint8)
    for j in range(out.shape[0]):
        for i in range(GRID):
            # マスの真ん中半分の中央値を取り、JPEG のにじみを避ける
            blk = a[int((j + .25) * s):int((j + .75) * s) + 1, int((i + .25) * s):int((i + .75) * s) + 1].reshape(-1, 3)
            r, g, b = np.median(blk, 0).astype(int)
            out[j, i] = (r, g, b, 0 if r > 180 and g < 110 and b > 180 else 255)
    return Image.fromarray(out)


def book(paths: list[str]) -> None:
    frames = [native(p) for p in paths]
    boxes = [f.getbbox() for f in frames]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    w, h = box[2] - box[0], box[3] - box[1]
    sheet = Image.new('RGBA', (w * len(frames), h))
    for k, f in enumerate(frames):
        sheet.paste(f.crop(box), (k * w, 0))
    sheet.save(ASSETS / 'notebook.png')
    print('notebook.png', sheet.size, 'frame', (w, h), 'crop', box)


def sketch(path: str, char: str) -> None:
    src = Image.open(path)
    if src.mode in ('RGBA', 'LA', 'P'):
        # 背景が透明な絵は白い紙に置いてから線を抜く
        src = src.convert('RGBA')
        paper = Image.new('RGBA', src.size, 'white')
        paper.alpha_composite(src)
        src = paper
    im = src.convert('L')
    a = np.asarray(im, np.float32)
    rim = np.concatenate([a[:8].ravel(), a[-8:].ravel(), a[:, :8].ravel(), a[:, -8:].ravel()])
    if np.median(rim) > 225:
        # 白い紙に描いた絵はそのまま線を抜く
        mask = np.ones_like(a)
    else:
        # 灰色の紙＋白いふちの絵は、ふちの内側だけを使う。濃い髪で途切れるふちを閉じてから外側を塗りつぶす
        small = im.resize((256, 256), Image.BOX)
        edge = small.point(lambda v: 255 if v > 205 else 0).filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.MinFilter(19))
        pad = Image.new('L', (258, 258), 0)
        pad.paste(edge, (1, 1))
        ImageDraw.floodfill(pad, (0, 0), 128)
        inside = pad.crop((1, 1, 257, 257)).point(lambda v: 0 if v == 128 else 255)
        m = inside.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(2.5)).resize(im.size, Image.BICUBIC)
        mask = np.asarray(m, np.float32) / 255
    alpha = Image.fromarray((np.clip((240 - a) / 200, 0, 1) * mask * 255).astype(np.uint8))
    # 縦長の絵は幅いっぱいの正方形を、描いてあるところの少し上から切り出す
    w, h = im.size
    if h > w:
        top = alpha.point(lambda v: 255 if v > 60 else 0).getbbox()[1]
        box = (0, min(max(0, top - w // 20), h - w), w, min(max(0, top - w // 20), h - w) + w)
        alpha = alpha.crop(box)
    out = Image.merge('LA', (Image.new('L', alpha.size, 44), alpha)).convert('RGBA').resize((512, 512), Image.LANCZOS)
    dest = ASSETS / 'sketch' / f'{char}.webp'
    dest.parent.mkdir(exist_ok=True)
    out.save(dest, quality=82, method=6)
    print(dest.relative_to(ROOT), dest.stat().st_size)


def font() -> None:
    from fontTools import subset

    text = set('0123456789/／?？・…ー〜～()（）.,、。!！ ')
    for f in (ROOT / 'src' / 'locales').glob('*/solo.json'):
        d = json.loads(f.read_text())
        for c in d['chars'].values():
            text |= set(c['name']) | set(c['profile'])
        for k in ('hard', 'locked', 'got', 'zukanBtn'):
            text |= set(d[k])
        text |= set(json.dumps(d.get('book', {}), ensure_ascii=False)) | set(json.dumps(d['groups'], ensure_ascii=False))
        text |= set(d['final']['sealed']) | set(d['final']['hint']) | set(d['bag']['left'])
    folder = Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/font')
    for name in ('ZenKurenaido-Regular', 'KleeOne-SemiBold'):
        dest = ASSETS / 'fonts' / f'{name}.woff2'
        opts = subset.Options()
        opts.flavor = 'woff2'
        opts.layout_features = ['*']
        fnt = subset.load_font(str(folder / f'{name}.ttf'), opts)
        sub = subset.Subsetter(opts)
        sub.populate(text=''.join(sorted(text)))
        sub.subset(fnt)
        subset.save_font(fnt, str(dest), opts)
        print(dest.relative_to(ROOT), dest.stat().st_size)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'book':
        book(sys.argv[2:])
    elif cmd == 'sketch':
        sketch(sys.argv[2], sys.argv[3])
    elif cmd == 'font':
        font()
