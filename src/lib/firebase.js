'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';

// Use env if provided (CI/E2E), fall back to your current keys locally/prod
const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyD43PyWsi0WarDfC0WH-yWopabFcOVxoTY',
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'travelog-529e5.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'travelog-529e5',
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'travelog-529e5.firebasestorage.app',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '763517277198',
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    '1:763517277198:web:fa6fbc60ca747f6981985f',
};

// Prevent duplicate init on Next.js Fast Refresh
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Only point to emulator when explicitly enabled
if (process.env.NEXT_PUBLIC_USE_AUTH_EMULATOR === 'true') {
  if (typeof window !== 'undefined' && !globalThis.__authEmu__) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', {
      disableWarnings: true,
    });
    globalThis.__authEmu__ = true; // mark so we don't reconnect on HMR
  }
}

export { app };
