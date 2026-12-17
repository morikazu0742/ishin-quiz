import { getApps, initializeApp } from 'firebase/app';
import { firebaseConfig } from './firebaseConfig';

export const firebaseApp = () => getApps()[0] ?? initializeApp(firebaseConfig);
