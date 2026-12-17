// src/data/packs.json と src/locales/<言語>/ の問題を Firestore の packs コレクションへ書き込む。
//   node scripts/publish-questions.mjs --dry-run   書き込まずに内容を確認
//   FIREBASE_SERVICE_ACCOUNT='<サービスアカウントのJSON>' node scripts/publish-questions.mjs
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

const packs = readJson('src/data/packs.json');
const langs = readdirSync(new URL('src/locales/', root));

const docs = packs.map(({ id, ...meta }, order) => {
  const locales = {};
  for (const lang of langs) {
    const ui = readJson(`src/locales/${lang}/ui.json`);
    const qs = readJson(`src/locales/${lang}/questions.json`)[id];
    if (!qs) continue;
    for (const [i, [q, o]] of qs.entries()) {
      if (typeof q !== 'string' || o?.length !== 4) throw new Error(`${lang}/${id} の ${i + 1} 問目: 選択肢は4つにする`);
    }
    const { name, desc } = ui.packs?.[id] ?? {};
    if (!name || !desc) throw new Error(`${lang}/ui.json に packs.${id}.name / desc がない`);
    locales[lang] = { name, desc, questions: qs.map(([q, o]) => ({ q, o })) };
  }
  return { id, data: { ...meta, order, locales } };
});

for (const { id, data } of docs) {
  const counts = Object.entries(data.locales).map(([l, v]) => `${l}:${v.questions.length}`).join(' ');
  console.log(`${id.padEnd(8)} ${data.lock.padEnd(5)} ${counts}`);
}

if (process.argv.includes('--dry-run')) process.exit(0);

const { initializeApp, cert, applicationDefault } = await import('firebase-admin/app');
const { getFirestore } = await import('firebase-admin/firestore');
const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
initializeApp({ credential: sa ? cert(JSON.parse(sa)) : applicationDefault() });

const db = getFirestore();
const batch = db.batch();
for (const { id, data } of docs) batch.set(db.collection('packs').doc(id), data);
await batch.commit();

// 消したパックが残っていても、アプリは packs.json にない旧パックを表示し続けるので知らせる
const extra = (await db.collection('packs').listDocuments()).map((d) => d.id).filter((id) => !packs.some((p) => p.id === id));
if (extra.length) console.warn(`Firestore だけにあるパック: ${extra.join(', ')}`);
console.log(`${docs.length} パックを書き込みました`);
