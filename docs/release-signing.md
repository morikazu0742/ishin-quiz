# ストア提出用の署名付き AAB を作る

Google Play に出すアプリは「アップロード鍵」で署名した AAB（Android App Bundle）が必要です。
ビルドは GitHub Actions の「Android release (signed AAB)」が行います。
鍵を作って GitHub Secrets に登録するところまでは、ここに書いた手順で手作業で行ってください。

## 0. 先に決めておくこと

- `capacitor.config.json` の `appId` を自分用に変える（例：`com.<自分の名前>.ishinquiz`）。
  `com.example` のままだと workflow は止まります。Play に一度出すと変えられません。
- `package.json` の `version` がアプリの表示バージョン（versionName）になります。出すたびに上げると分かりやすいです（例：`0.1.0` → `1.0.0`）。

## 1. アップロード鍵を作る（最初の1回だけ）

Java（JDK）が入っている PC で、ターミナルから次を実行します。
JDK が無ければ [Adoptium](https://adoptium.net/) の Temurin を入れると `keytool` が使えます。

```bash
keytool -genkeypair -v \
  -keystore upload.jks \
  -alias upload \
  -keyalg RSA -keysize 2048 \
  -validity 10000
```

- パスワードを2回聞かれます（これが **鍵ストアのパスワード**）。
- 名前・組織などを聞かれますが、本名や適当な値で構いません。
- 最近の keytool では鍵のパスワードは鍵ストアのパスワードと同じになります。別に聞かれた場合はそれが **鍵のパスワード** です。
- `-alias` に付けた名前（上の例では `upload`）が **エイリアス** です。

### 鍵のバックアップ（必ず）

`upload.jks` とパスワード・エイリアスは、パスワードマネージャーなど安全な場所に保管してください。
なくすと Play へのアップデートが出せなくなります（Play アプリ署名を使っていればサポートに鍵のリセットを依頼できますが、時間がかかります）。

- `upload.jks` は **リポジトリに入れない** でください（`.gitignore` で `*.jks` を除外済み）。
- チャットやメールに貼らないでください。

## 2. 鍵を base64 の文字列にする

GitHub Secrets には文字しか入らないので、鍵ファイルを base64 に変換します。

macOS:

```bash
base64 -i upload.jks | pbcopy
```

Linux:

```bash
base64 -w 0 upload.jks
```

Windows（PowerShell）:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload.jks")) | Set-Clipboard
```

## 3. GitHub Secrets に登録する

リポジトリの **Settings → Secrets and variables → Actions → New repository secret** で、次の4つを登録します。

| 名前 | 中身 |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | 手順2の base64 文字列 |
| `ANDROID_KEYSTORE_PASSWORD` | 鍵ストアのパスワード |
| `ANDROID_KEY_ALIAS` | エイリアス（例：`upload`） |
| `ANDROID_KEY_PASSWORD` | 鍵のパスワード（keytool で別に聞かれなかったら鍵ストアのパスワードと同じ） |

## 4. AAB をビルドする

1. リポジトリの **Actions** タブ → 左の「Android release (signed AAB)」→ **Run workflow**。
2. `versionCode` は空欄で構いません（実行番号が自動で入ります）。
   Play に出した値より大きくする必要があるので、手で指定する場合は前回より大きい数字にします。
3. 終わったら実行結果ページ下の Artifacts から `ishin-quiz-release-aab-...` をダウンロードし、zip を展開して `.aab` を取り出します。

workflow が赤くなったときは、ログの先頭の「Check app settings and secrets」を見ると、appId や Secrets のどれが足りないかが出ます。

## 5. Play Console にアップロードする

1. [Play Console](https://play.google.com/console) でアプリを作成する（デベロッパー登録が必要）。
2. 最初の提出時に **Play アプリ署名**（Play App Signing）を使う設定にする（標準で有効）。
   Google が配布用の鍵を管理し、手元の `upload.jks` はアップロード用として使われます。
3. 「テスト → 内部テスト」などのトラックで新しいリリースを作り、`.aab` をアップロードする。
4. ストア掲載情報・コンテンツのレーティング・データセーフティなどを埋めて審査に出す。

## 出すたびにやること

1. 必要なら `package.json` の `version` を上げて push。
2. Actions で「Android release (signed AAB)」を実行。
3. できた `.aab` を Play Console にアップロード。
