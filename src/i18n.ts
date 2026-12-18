import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en/ui.json';
import enQ from './locales/en/questions.json';
import enC from './locales/en/cards.json';
import enS from './locales/en/solo.json';
import ja from './locales/ja/ui.json';
import jaQ from './locales/ja/questions.json';
import jaC from './locales/ja/cards.json';
import jaS from './locales/ja/solo.json';
import zhHans from './locales/zh-Hans/ui.json';
import zhHansQ from './locales/zh-Hans/questions.json';
import zhHansC from './locales/zh-Hans/cards.json';
import zhHansS from './locales/zh-Hans/solo.json';
import zhHant from './locales/zh-Hant/ui.json';
import zhHantQ from './locales/zh-Hant/questions.json';
import zhHantC from './locales/zh-Hant/cards.json';
import zhHantS from './locales/zh-Hant/solo.json';

export const LANGUAGES = ['ja', 'en', 'zh-Hans', 'zh-Hant'] as const;
export type Language = (typeof LANGUAGES)[number];

const resources = {
  ja: { ui: ja, questions: jaQ, solo: jaS, cards: jaC },
  en: { ui: en, questions: enQ, solo: enS, cards: enC },
  'zh-Hans': { ui: zhHans, questions: zhHansQ, solo: zhHansS, cards: zhHansC },
  'zh-Hant': { ui: zhHant, questions: zhHantQ, solo: zhHantS, cards: zhHantC },
};

export function detectLanguage(tags: readonly string[]): Language {
  for (const raw of tags) {
    const tag = raw.toLowerCase();
    if (tag.startsWith('ja')) return 'ja';
    if (tag.startsWith('en')) return 'en';
    // zh-TW / zh-HK / zh-MO は地域タグだけで繁体字を示すことが多い
    if (tag.startsWith('zh')) return /hant|-tw|-hk|-mo/.test(tag) ? 'zh-Hant' : 'zh-Hans';
  }
  return 'en';
}

void i18n.use(initReactI18next).init({
  resources,
  lng: detectLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]),
  fallbackLng: 'en',
  ns: ['ui', 'questions', 'solo', 'cards'],
  defaultNS: 'ui',
  interpolation: { escapeValue: false },
  initAsync: false,
});

document.documentElement.lang = i18n.language;
document.title = i18n.t('meta.title');

export default i18n;
