'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { AUTHORIZED_ADMIN_EMAIL } from '../platform/adminAccess';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// CRITICAL: Explicitly pass firebaseConfig.firestoreDatabaseId
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_ADMIN_EMAIL = AUTHORIZED_ADMIN_EMAIL;

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence).catch(() => {});
  testConnection();
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(email: string, password: string, username: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (cred.user && username.trim()) {
    await updateProfile(cred.user, { displayName: username.trim() }).catch(() => {});
  }
  if (cred.user) {
    sendEmailVerification(cred.user).catch(() => {});
  }
  return cred;
}

export async function resetPasswordEmail(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function logOut() {
  return signOut(auth);
}
