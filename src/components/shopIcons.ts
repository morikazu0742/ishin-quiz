import type { Sprite } from '../solo/sprites';

/** 遊び方: 相談屋の帳面 */
export const LEDGER: Sprite = {
  rows: [
    '.KKKKKKKKKKKKK..',
    'KbBBBBBBBBBBBBK.',
    'KbBBBBBBBBBBBBKC',
    'KbBBKKKKKKKBBBKC',
    'KbBBKCCCCCKBBBKC',
    'KbBBKCddddKBBBKC',
    'KbBBKCCCCCKBBBKC',
    'KbBBKCddCCKBBBKC',
    'KbBBKCCCCCKBBBKC',
    'KbBBKKKKKKKBBBKC',
    'KbBBBBBBBBBBBBKC',
    'KbBBBBBBBBBBBBKC',
    'KbBBBBBBBBBBRBKC',
    'KbBBBBBBBBBBRBKC',
    'KKKKKKKKKKKKRKKC',
    '.CCCCCCCCCCCRRC.',
  ],
  pal: { B: '#8a5530', b: '#5e3519', C: '#f3e6c8', d: '#8c7a62', R: '#c0392b' },
};

/** 設定: 歯車を焼き付けた吊り看板 */
export const SIGNBOARD: Sprite = {
  rows: [
    'KKKKKKKKKKKKKKKK',
    '...K........K...',
    '...K........K...',
    '.KKKKKKKKKKKKKK.',
    '.KTTTTTYYTTTTTK.',
    '.KTTTYTYYTYTTTK.',
    '.KTTYYYYYYYYTTK.',
    '.KTTTYYyyYYTTTK.',
    '.KTYYYyTTyYYYTK.',
    '.KTYYYyTTyYYYTK.',
    '.KTTTYYyyYYTTTK.',
    '.KTTYYYYYYYYTTK.',
    '.KTTTYTYYTYTTTK.',
    '.KTTTTTYYTTTTTK.',
    '.KBBBBBBBBBBBBK.',
    '.KKKKKKKKKKKKKK.',
  ],
  pal: { T: '#b07a45', B: '#7a4a26', Y: '#f2c260', y: '#c98f1a', K: '#24170f' },
};
