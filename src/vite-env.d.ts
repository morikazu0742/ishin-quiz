/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** 画面では使わない。scripts/android-config.mjs が AndroidManifest に入れる */
  readonly VITE_ADMOB_APP_ID: string;
  readonly VITE_ADMOB_REWARD_ID: string;
  /** 未設定なら Firestore から取得せず、同梱の問題だけで動く */
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  readonly VITE_WEB_URL?: string;
  readonly VITE_FIREBASE_EMULATOR?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
