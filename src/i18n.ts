import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en/ui.json';
import enQ from './locales/en/questions.json';
import ja from './locales/ja/ui.json';
import jaQ from './locales/ja/questions.json';
import zhHans from './locales/zh-Hans/ui.json';
import zhHansQ from './locales/zh-Hans/questions.json';
import zhHant from './locales/zh-Hant/ui.json';
import zhHantQ from './locales/zh-Hant/questions.json';

export const LANGUAGES = ['ja', 'en', 'zh-Hans', 'zh-Hant'] as const;
export type Language = (typeof LANGUAGES)[number];

const resources = {
  ja: { ui: ja, questions: jaQ },
  en: { ui: en, questions: enQ },
  'zh-Hans': { ui: zhHans, questions: zhHansQ },
  'zh-Hant': { ui: zhHant, questions: zhHantQ },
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
  ns: ['ui', 'questions'],
  defaultNS: 'ui',
  interpolation: { escapeValue: false },
  initAsync: false,
});

document.documentElement.lang = i18n.language;
document.title = i18n.t('meta.title');

export default i18n;
