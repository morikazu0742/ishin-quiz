// android/ はコミットせず毎回生成するので、AdMob アプリID・アイコン・既定のアプリ名をここで入れ直す。
// cap add android の後、cap sync の前に実行する。--release で .env.release の本番IDを使う。
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { loadEnv } from 'vite';

const TEST_PUBLISHER = 'ca-app-pub-3940256099942544';
const release = process.argv.includes('--release');
const env = loadEnv(release ? 'release' : 'production', process.cwd(), 'VITE_ADMOB_');
const appId = (env.VITE_ADMOB_APP_ID || '').trim();
const rewardId = (env.VITE_ADMOB_REWARD_ID || '').trim();
const fail = (m) => { console.error(m); process.exit(1); };

if (!/^ca-app-pub-\d+~\d+$/.test(appId)) fail(`VITE_ADMOB_APP_ID の形が正しくありません（~ が入っている方です）: ${appId}`);
if (!/^ca-app-pub-\d+\/\d+$/.test(rewardId)) fail(`VITE_ADMOB_REWARD_ID の形が正しくありません（/ が入っている方です）: ${rewardId}`);
const isTest = (id) => id.startsWith(TEST_PUBLISHER);
if (release && (isTest(appId) || isTest(rewardId))) fail('リリース用ビルドなのにテスト用IDになっています。.env.release を確認してください');

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
const stringsPath = 'android/app/src/main/res/values/strings.xml';

let manifest = readFileSync(manifestPath, 'utf8');
const meta = '<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />';
if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  manifest = manifest.replace(/(<application\b[^>]*>)/, `$1\n        ${meta}`);
  if (!manifest.includes(meta)) fail('AndroidManifest.xml に <application> が見つかりません');
  writeFileSync(manifestPath, manifest);
}

let strings = readFileSync(stringsPath, 'utf8');
const line = `<string name="admob_app_id">${appId}</string>`;
if (strings.includes('name="admob_app_id"')) {
  strings = strings.replace(/<string name="admob_app_id">[^<]*<\/string>/, line);
} else {
  strings = strings.replace('</resources>', `    ${line}\n</resources>`);
}
// 端末の言語に合うものが無いときは英語名。各言語の名前は resources/android/res/values-*/strings.xml
const DEFAULT_APP_NAME = 'Yomi the Listener';
strings = strings.replace(/(<string name="(?:app_name|title_activity_main)">)[^<]*(<\/string>)/g, `$1${DEFAULT_APP_NAME}$2`);
writeFileSync(stringsPath, strings);

// アイコンは scripts/icon-sprite.py で作る
cpSync('resources/android/res', 'android/app/src/main/res', { recursive: true });
