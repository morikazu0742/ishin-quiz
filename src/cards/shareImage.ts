import { encode } from 'uqr';
import { PAL, type Sprite } from '../solo/sprites';
import { ALL_CARDS, tierOfCard, type Tier } from './cards';
import { CARD_SPRITES } from './sprites';

export const SHARE_URL = 'https://morikazu0742.github.io/ishin-quiz/';

const W = 1080;
const H = 1350;
const INK = '#1f1a2e';
const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Noto Sans CJK JP",sans-serif';

/** CSS の .t0〜.t4 と同じ色 */
const TIER_STYLE: Record<Tier, { frame: string[]; inner: string; art: string[]; text: string }> = {
  0: { frame: ['#8a4b22', '#e3a36b', '#8a4b22'], inner: '#fbeee2', art: ['#f6dcc4', '#e9bf98'], text: '#2a2238' },
  1: { frame: ['#7d8792', '#f2f5f8', '#7d8792'], inner: '#f3f5f8', art: ['#eef2f6', '#c9d3de'], text: '#2a2238' },
  2: { frame: ['#a8770a', '#ffe58a', '#c9900e', '#fff1b8', '#a8770a'], inner: '#fff9e3', art: ['#fff1b8', '#ffd76a'], text: '#2a2238' },
  3: { frame: ['#ff6b8b', '#ffd23f', '#6ee7a8', '#5bc0ff', '#b18cff', '#ff6b8b'], inner: '#fdfbff', art: ['#ffe0ec', '#e0f4ff', '#e9ffe9'], text: '#2a2238' },
  4: { frame: ['#ffffff', '#ffb3e6', '#b3e5ff', '#fff3b0', '#c9b3ff', '#ffffff'], inner: '#241d3a', art: ['#5b47a8', '#1f1a2e'], text: '#ffffff' },
};

export interface ShareCardInput {
  cardId: string;
  pct: number;
  /** 例: 「かずま & ゆき」 */
  who?: string;
  title: string;
  rateLabel: string;
  message?: string;
  tierName: string;
  cardName: string;
  cardLine: string;
  packName: string;
  footer: string;
  lang: string;
}

type Ctx = CanvasRenderingContext2D;

const font = (weight: number, px: number) => `${weight} ${px}px ${FONT}`;

function gradient(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: string[]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, k) => g.addColorStop(k / (stops.length - 1), c));
  return g;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** 英語は単語、日中は1文字ずつで折り返す */
function wrap(ctx: Ctx, text: string, maxW: number, maxLines: number) {
  const units = /[\u3000-\u9fff\uff00-\uffef]/.test(text) ? [...text] : text.split(/(?<= )/);
  const lines: string[] = [];
  let cur = '';
  for (const u of units) {
    if (cur && ctx.measureText(cur + u).width > maxW) {
      lines.push(cur.trimEnd());
      cur = u.trimStart();
    } else cur += u;
  }
  if (cur) lines.push(cur.trimEnd());
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/.$/, '…');
  }
  return lines;
}

function fitText(ctx: Ctx, text: string, weight: number, px: number, maxW: number) {
  ctx.font = font(weight, px);
  while (px > 12 && ctx.measureText(text).width > maxW) ctx.font = font(weight, --px);
}

function drawSprite(ctx: Ctx, sprite: Sprite, x: number, y: number, dot: number) {
  sprite.rows.forEach((row, ry) => {
    [...row].forEach((c, rx) => {
      if (c === '.') return;
      ctx.fillStyle = sprite.pal?.[c] ?? PAL[c];
      ctx.fillRect(x + rx * dot, y + ry * dot, dot, dot);
    });
  });
}

function drawQr(ctx: Ctx, text: string, x: number, y: number, size: number) {
  const { data } = encode(text, { border: 2 });
  const cell = size / data.length;
  roundRect(ctx, x - 8, y - 8, size + 16, size + 16, 16, '#fff');
  ctx.fillStyle = INK;
  data.forEach((row, ry) => row.forEach((on, rx) => {
    if (on) ctx.fillRect(Math.floor(x + rx * cell), Math.floor(y + ry * cell), Math.ceil(cell), Math.ceil(cell));
  }));
}

function drawCard(ctx: Ctx, input: ShareCardInput, cx: number, cy: number) {
  const tier = tierOfCard(input.cardId);
  const st = TIER_STYLE[tier];
  const w = 470;
  const h = 658;
  const b = 22;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.translate(-w / 2, -h / 2);

  ctx.shadowColor = 'rgb(31 26 46 / .35)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, 0, 0, w, h, 34, gradient(ctx, 0, 0, w, h, st.frame));
  ctx.shadowColor = 'transparent';
  roundRect(ctx, b, b, w - b * 2, h - b * 2, 18, st.inner);

  const innerW = w - b * 2;
  ctx.fillStyle = st.text;
  ctx.font = font(800, 26);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(input.tierName, b + 20, b + 34);
  ctx.textAlign = 'right';
  ctx.fillStyle = tier === 4 ? '#ffd23f' : st.frame[0];
  ctx.fillText('◆'.repeat(tier + 1), w - b - 20, b + 34);

  const artX = b + 18;
  const artY = b + 64;
  const artW = innerW - 36;
  const artH = 320;
  roundRect(ctx, artX, artY, artW, artH, 12, gradient(ctx, artX, artY, artX + artW, artY + artH, st.art));
  const sprite = CARD_SPRITES[input.cardId];
  const dot = 18;
  drawSprite(ctx, sprite, artX + (artW - sprite.rows[0].length * dot) / 2, artY + (artH - sprite.rows.length * dot) / 2, dot);
  if (tier >= 3) {
    ctx.globalAlpha = tier === 4 ? 0.12 : 0.18;
    roundRect(ctx, b, b, innerW, h - b * 2, 18, gradient(ctx, 0, 0, w, h, ['#ff7aa2', '#ffd23f', '#6ee7a8', '#5bc0ff', '#b18cff', '#ff7aa2']));
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = st.text;
  ctx.textAlign = 'center';
  fitText(ctx, input.cardName, 800, 40, innerW - 40);
  ctx.fillText(input.cardName, w / 2, artY + artH + 46);

  ctx.font = font(500, 26);
  const lines = wrap(ctx, input.cardLine, innerW - 60, 2);
  const lineY = artY + artH + 84;
  roundRect(ctx, b + 18, lineY, innerW - 36, 100, 12, tier === 4 ? 'rgb(255 255 255 / .1)' : 'rgb(31 26 46 / .06)');
  ctx.fillStyle = st.text;
  lines.forEach((l, k) => ctx.fillText(l, w / 2, lineY + 50 + (k - (lines.length - 1) / 2) * 36));

  ctx.font = font(800, 20);
  ctx.globalAlpha = 0.7;
  ctx.textAlign = 'left';
  ctx.fillText(input.packName, b + 20, h - b - 26);
  ctx.textAlign = 'right';
  ctx.fillText(`No.${String(ALL_CARDS.indexOf(input.cardId) + 1).padStart(2, '0')}`, w - b - 20, h - b - 26);
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** SNS に貼りやすい 4:5 の結果画像 */
export async function renderShareImage(input: ShareCardInput): Promise<HTMLCanvasElement> {
  // canvas は @font-face の読み込みを待たないので、使う字を先に読ませる
  const all = Object.values(input).join('');
  await Promise.all([document.fonts.load(font(800, 40), all), document.fonts.load(font(500, 40), all)]).catch(() => {});

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.lang = input.lang;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffd84d';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgb(255 255 255 / .28)';
  for (let y = 0; y < H; y += 54) for (let x = (y / 54) % 2 ? 27 : 0; x < W; x += 54) ctx.fillRect(x, y, 8, 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = font(800, 36);
  const tw = ctx.measureText(input.title).width + 64;
  roundRect(ctx, (W - tw) / 2, 48, tw, 68, 34, INK);
  ctx.fillStyle = '#ffd84d';
  ctx.fillText(input.title, W / 2, 84);

  ctx.fillStyle = INK;
  let y = 160;
  if (input.who) {
    fitText(ctx, input.who, 800, 44, W - 120);
    ctx.fillText(input.who, W / 2, y);
    y += 58;
  }
  ctx.font = font(800, 32);
  ctx.globalAlpha = 0.75;
  ctx.fillText(input.rateLabel, W / 2, y);
  ctx.globalAlpha = 1;

  ctx.font = font(800, 170);
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 18;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  const pctY = y + 112;
  ctx.strokeText(`${input.pct}%`, W / 2, pctY);
  ctx.fillText(`${input.pct}%`, W / 2, pctY);

  let cardTop = pctY + 110;
  if (input.message) {
    ctx.fillStyle = INK;
    fitText(ctx, input.message, 800, 40, W - 120);
    ctx.fillText(input.message, W / 2, pctY + 112);
    cardTop += 50;
  }
  const footTop = H - 190;
  drawCard(ctx, input, W / 2, (cardTop + footTop) / 2);

  roundRect(ctx, 40, footTop + 16, W - 80, 150, 28, 'rgb(255 255 255 / .85)');
  drawQr(ctx, SHARE_URL, 70, footTop + 31, 120);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  fitText(ctx, input.footer, 800, 34, W - 340);
  ctx.fillText(input.footer, 236, footTop + 70);
  ctx.font = font(500, 26);
  ctx.globalAlpha = 0.7;
  ctx.fillText(SHARE_URL.replace('https://', ''), 236, footTop + 118);
  ctx.globalAlpha = 1;

  return canvas;
}
