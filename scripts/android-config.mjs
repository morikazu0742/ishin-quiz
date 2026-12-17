// AdMob の ID とアプリアイコンをアプリに書き込む。npm run build と npx cap add android のあと、npx cap sync android の前に実行する。
//   - android/ の AndroidManifest.xml と strings.xml に AdMob アプリIDを入れる
//   - dist/ads-config.js（Capacitor の webDir）にリワード広告ユニットIDを書き出す（index.html が読み込む）
//   - resources/android/res/ のアプリアイコンを android/app/src/main/res/ に上書きコピーする
// android/ をコミットしない運用のため、毎回のビルドでこのスクリプトが設定を入れ直す。
//
// 環境変数が無ければ Google 公式のテスト用IDを使う（debug 版は常にこちら）。
// 本番IDは GitHub の Settings > Secrets and variables > Actions > Variables に登録し、
// リリース用 workflow だけが渡す:
//   ADMOB_APP_ID     ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy（~ が入っている方）
//   ADMOB_REWARD_ID  ca-app-pub-xxxxxxxxxxxxxxxx/zzzzzzzzzz（/ が入っている方）
// --release を付けると、本番IDが無いときにエラーで止める。
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const TEST_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const TEST_REWARD_ID = 'ca-app-pub-3940256099942544/5224354917';
const release = process.argv.includes('--release');

const appId = (process.env.ADMOB_APP_ID || '').trim();
const rewardId = (process.env.ADMOB_REWARD_ID || '').trim();
const fail = (m) => { console.error(m); process.exit(1); };

if (release && (!appId || !rewardId)) {
  fail('リリース用ビルドには、リポジトリ変数 ADMOB_APP_ID と ADMOB_REWARD_ID の両方が必要です');
}
if (appId && !/^ca-app-pub-\d+~\d+$/.test(appId)) fail(`ADMOB_APP_ID の形が正しくありません（~ が入っている方です）: ${appId}`);
if (rewardId && !/^ca-app-pub-\d+\/\d+$/.test(rewardId)) fail(`ADMOB_REWARD_ID の形が正しくありません（/ が入っている方です）: ${rewardId}`);

const useAppId = appId || TEST_APP_ID;
const useRewardId = rewardId || TEST_REWARD_ID;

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
const line = `<string name="admob_app_id">${useAppId}</string>`;
if (strings.includes('name="admob_app_id"')) {
  strings = strings.replace(/<string name="admob_app_id">[^<]*<\/string>/, line);
} else {
  strings = strings.replace('</resources>', `    ${line}\n</resources>`);
}
writeFileSync(stringsPath, strings);

// webDir（dist/）は npm run build で作られる。ビルド前に実行すると書き出し先が無いので止める
const webDir = JSON.parse(readFileSync('capacitor.config.json', 'utf8')).webDir;
if (!existsSync(webDir)) fail(`${webDir}/ が見つかりません。先に npm run build を実行してください`);
writeFileSync(`${webDir}/ads-config.js`,
  `// scripts/android-config.mjs が生成するファイル。手で編集しない\nwindow.ISHIN_ADS = ${JSON.stringify({ reward: useRewardId })};\n`);

// アプリアイコン（元絵は resources/icon.svg）。Capacitor の初期アイコンを置き換える
cpSync('resources/android/res', 'android/app/src/main/res', { recursive: true });
console.log('アプリアイコン: resources/android/res をコピーしました');

const tag = (v, t) => (v === t ? '（テスト用）' : '（本番）');
console.log(`AdMob アプリID: ${useAppId}${tag(useAppId, TEST_APP_ID)}`);
console.log(`リワード広告ユニットID: ${useRewardId}${tag(useRewardId, TEST_REWARD_ID)}`);
