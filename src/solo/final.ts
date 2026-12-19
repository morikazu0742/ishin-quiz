import type { CharId } from './chars';

const MASTERS = 'ishinMasters';
const MET = 'ishinFinalMet';
const NEEDED: CharId[] = ['rei', 'luna'];

const masters = (): CharId[] => {
  try {
    return JSON.parse(localStorage.getItem(MASTERS) ?? '[]');
  } catch {
    return [];
  }
};

/** 見抜き名人（9割以上）で終えた相談者を覚えておく */
export const markMaster = (c: CharId) => {
  const m = masters();
  if (!m.includes(c)) localStorage.setItem(MASTERS, JSON.stringify([...m, c]));
};

export const finalMet = () => !!localStorage.getItem(MET);
export const meetFinal = () => localStorage.setItem(MET, '1');
/** レイとルナの両方を見抜き名人で終えたあと、まだ灰島に会っていなければ店先に現れる */
export const finalArrives = () => !finalMet() && NEEDED.every((c) => masters().includes(c));

const REVEALED = 'ishinFinalRevealed';
/** 選択画面でシルエットが砕ける演出を見たか */
export const finalRevealed = () => !!localStorage.getItem(REVEALED);
export const revealFinal = () => localStorage.setItem(REVEALED, '1');
