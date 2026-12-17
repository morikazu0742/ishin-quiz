import { connectAuthEmulator, getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  Timestamp, collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, onSnapshot, orderBy, query, runTransaction,
  serverTimestamp, setDoc, updateDoc, writeBatch, type FieldValue,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { firebaseApp } from '../lib/firebase';
import { shuffle } from '../lib/game';
import { NATIVE } from '../lib/native';

export const MAX_PLAYERS = 10;
export const CODE_LENGTH = 6;
// 読み間違えやすい 0/O, 1/I/L は使わない
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TTL_MS = 24 * 60 * 60 * 1000;

export type Phase = 'lobby' | 'play' | 'reveal' | 'done';
/** star: 主役の答えをみんなで当てる / sync: 全員が答え、多数派と同じなら得点 */
export type Rule = 'star' | 'sync';

export interface RoomQuestion { q: string; o: string[] }

export interface Room {
  host: string;
  rule: Rule;
  phase: Phase;
  qs: RoomQuestion[];
  i: number;
  star: string;
  order: string[];
  /** 答え合わせが済んだ問題の全員の答え。reveals[問題番号][uid] */
  reveals: Record<string, Record<string, number>>;
}

export interface Player { id: string; name: string }

/** 回答済みの印。答えそのものは votes に隠し、答え合わせで reveals に出す */
export interface Pick { i: number; uid: string }

export class RoomError extends Error {
  constructor(readonly reason: 'notFound' | 'started' | 'full' | 'unavailable') {
    super(reason);
  }
}

// npm run dev:online で Firebase エミュレーターにつなぐ
const EMULATOR = import.meta.env.VITE_FIREBASE_EMULATOR;
if (EMULATOR) {
  connectAuthEmulator(getAuth(firebaseApp()), `http://${EMULATOR}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(getFirestore(firebaseApp()), EMULATOR, 8080);
}

const db = () => getFirestore(firebaseApp());
const roomRef = (code: string) => doc(db(), 'rooms', code);
const expireAt = () => Timestamp.fromMillis(Date.now() + TTL_MS);

export async function signIn(): Promise<string> {
  const auth = getAuth(firebaseApp());
  await auth.authStateReady();
  try {
    return auth.currentUser?.uid ?? (await signInAnonymously(auth)).user.uid;
  } catch (e) {
    console.warn('auth', e);
    throw new RoomError('unavailable');
  }
}

export function normalizeCode(s: string) {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
}

function newCode() {
  const r = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
  return Array.from(r, (n) => CODE_CHARS[n % CODE_CHARS.length]).join('');
}

async function addPlayer(code: string, uid: string, name: string) {
  await setDoc(doc(db(), 'rooms', code, 'players', uid), { name, at: serverTimestamp(), expireAt: expireAt() });
}

export async function createRoom(name: string, rule: Rule, qs: RoomQuestion[]): Promise<string> {
  const uid = await signIn();
  // 既にある部屋への setDoc はルールで拒否されるので、別のコードで作り直す
  for (let n = 0; n < 5; n++) {
    const code = newCode();
    try {
      await setDoc(roomRef(code), {
        host: uid, rule, phase: 'lobby', qs, i: 0, star: '', order: [], reveals: {},
        createdAt: serverTimestamp(), expireAt: expireAt(),
      } satisfies Room & Record<string, unknown>);
    } catch {
      continue;
    }
    await addPlayer(code, uid, name);
    return code;
  }
  throw new RoomError('unavailable');
}

export async function joinRoom(code: string, name: string) {
  const uid = await signIn();
  const snap = await getDoc(roomRef(code)).catch(() => null);
  if (!snap?.exists()) throw new RoomError('notFound');
  const players = await getDocs(collection(db(), 'rooms', code, 'players'));
  const already = players.docs.some((d) => d.id === uid);
  if (!already && snap.data().phase !== 'lobby') throw new RoomError('started');
  if (!already && players.size >= MAX_PLAYERS) throw new RoomError('full');
  if (!already || snap.data().phase === 'lobby') await addPlayer(code, uid, name);
}

export async function startGame(code: string, players: Player[]) {
  const order = shuffle(players.map((p) => p.id));
  await updateDoc(roomRef(code), { phase: 'play', i: 0, star: order[0], order, reveals: {} });
}

export async function submitPick(code: string, i: number, uid: string, k: number) {
  const id = `${i}_${uid}`;
  const batch = writeBatch(db());
  batch.set(doc(db(), 'rooms', code, 'votes', id), { i, uid, k, expireAt: expireAt() });
  batch.set(doc(db(), 'rooms', code, 'picks', id), { i, uid, expireAt: expireAt() });
  await batch.commit();
}

export async function reveal(code: string, i: number, uids: string[]) {
  const opened = await runTransaction(db(), async (tx) => {
    const r = (await tx.get(roomRef(code))).data() as Room | undefined;
    if (r?.phase !== 'play' || r.i !== i) return false;
    tx.update(roomRef(code), { phase: 'reveal' });
    return true;
  });
  if (!opened) return;
  // votes は phase が reveal になってから読める
  const votes = await Promise.all(uids.map((uid) => getDoc(doc(db(), 'rooms', code, 'votes', `${i}_${uid}`))));
  const all = Object.fromEntries(votes.flatMap((v) => (v.exists() ? [[v.data().uid as string, v.data().k as number]] : [])));
  await updateDoc(roomRef(code), { [`reveals.${i}`]: all });
}

export async function nextQuestion(code: string, room: Room) {
  const i = room.i + 1;
  const patch: Record<string, string | number | FieldValue> = i < room.qs.length
    ? { phase: 'play', i, star: room.order[i % room.order.length] }
    : { phase: 'done' };
  await updateDoc(roomRef(code), patch);
}

export interface RoomState {
  uid: string | null;
  room: Room | null | undefined;
  players: Player[];
  picks: Pick[];
}

export function useRoom(code: string): RoomState {
  const [uid, setUid] = useState<string | null>(null);
  const [room, setRoom] = useState<Room | null>();
  const [players, setPlayers] = useState<Player[]>([]);
  const [picks, setPicks] = useState<Pick[]>([]);

  useEffect(() => onAuthStateChanged(getAuth(firebaseApp()), (u) => setUid(u?.uid ?? null)), []);

  useEffect(() => {
    const base = roomRef(code);
    const offs = [
      onSnapshot(base, (s) => setRoom(s.exists() ? (s.data() as Room) : null), () => setRoom(null)),
      onSnapshot(query(collection(base, 'players'), orderBy('at')), (s) => {
        setPlayers(s.docs.map((d) => ({ id: d.id, name: d.data().name as string })));
      }),
      onSnapshot(collection(base, 'picks'), (s) => setPicks(s.docs.map((d) => d.data() as Pick))),
    ];
    return () => offs.forEach((off) => off());
  }, [code]);

  return { uid, room, players, picks };
}

export const starOf = (room: Room, i: number) => room.order[i % room.order.length];

/** sync で得点になる答え。2人以上が選んだ最多の答え（同数なら両方） */
export function majority(votes: Record<string, number>): number[] {
  const count = [0, 0, 0, 0];
  for (const k of Object.values(votes)) count[k]++;
  const max = Math.max(...count);
  return max < 2 ? [] : count.flatMap((c, k) => (c === max ? [k] : []));
}

/** その問題で uid が得点したか */
export function scored(room: Room, i: number, uid: string): boolean {
  const votes = room.reveals[i];
  const k = votes?.[uid];
  if (k === undefined) return false;
  if (room.rule === 'sync') return majority(votes).includes(k);
  const star = starOf(room, i);
  return uid !== star && votes[star] === k;
}

export interface Standing { player: Player; hits: number; read: number; asked: number }

/** hits: 得点した問題数。read/asked: 主役のとき何人に当てられたか（star のみ） */
export function standings(room: Room, players: Player[]): Standing[] {
  return players
    .map((player) => {
      let hits = 0, read = 0, asked = 0;
      for (const i of Object.keys(room.reveals).map(Number)) {
        if (scored(room, i, player.id)) hits++;
        if (room.rule !== 'star' || starOf(room, i) !== player.id) continue;
        for (const uid of Object.keys(room.reveals[i])) {
          if (uid === player.id) continue;
          asked++;
          if (scored(room, i, uid)) read++;
        }
      }
      return { player, hits, read, asked };
    })
    .sort((a, b) => b.hits - a.hits);
}

/** いちばん答えが一致した2人と、その一致数 */
export function bestPair(room: Room, players: Player[]): [Player, Player, number] | null {
  let best: [Player, Player, number] | null = null;
  for (const [x, a] of players.entries()) {
    for (const b of players.slice(x + 1)) {
      const same = Object.values(room.reveals).filter((v) => v[a.id] !== undefined && v[a.id] === v[b.id]).length;
      if (same && (!best || same > best[2])) best = [a, b, same];
    }
  }
  return best;
}

export function joinUrl(code: string) {
  const base = NATIVE ? import.meta.env.VITE_WEB_URL : `${location.origin}${location.pathname}`;
  return `${base}?room=${code}`;
}
