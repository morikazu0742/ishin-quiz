// AdMob のアプリIDとアプリアイコンを android/ に書き込む。npx cap add android のあと、npx cap sync android の前に実行する。
//   - AndroidManifest.xml と strings.xml に AdMob アプリIDを入れる
//   - resources/android/res/ のアプリアイコンを android/app/src/main/res/ に上書きコピーする
// android/ をコミットしない運用のため、毎回のビルドでこのスクリプトが設定を入れ直す。
//
// ID は画面のビルドと同じ .env ファイルから読む（Vite の loadEnv）:
//   node scripts/android-config.mjs            → .env（テスト用ID）
//   node scripts/android-config.mjs --release  → .env + .env.release（本番ID）
// --release のときは、本番IDになっていないとエラーで止める。
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { loadEnv } from 'vite';

const TEST_PUBLISHER = 'ca-app-pub-3940256099942544';
const release = process.argv.includes('--release');
const mode = release ? 'release' : 'production';
const env = loadEnv(mode, process.cwd(), 'VITE_ADMOB_');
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
writeFileSync(stringsPath, strings);

// アプリアイコン（元絵は resources/icon.svg）。Capacitor の初期アイコンを置き換える
cpSync('resources/android/res', 'android/app/src/main/res', { recursive: true });
console.log('アプリアイコン: resources/android/res をコピーしました');

const tag = (id) => (isTest(id) ? '（テスト用）' : '（本番）');
console.log(`モード: ${mode}`);
console.log(`AdMob アプリID: ${appId}${tag(appId)}`);
console.log(`リワード広告ユニットID: ${rewardId}${tag(rewardId)}`);
