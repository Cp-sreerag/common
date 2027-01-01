import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured: boolean = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.apiKey.startsWith('your_')
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  setPersistence(auth, browserLocalPersistence).catch(() => undefined);
  db = getFirestore(app);
  storage = getStorage(app);
  googleProvider = new GoogleAuthProvider();
}

export { app, auth, db, storage, googleProvider };

export function mapAuthError(codeOrMessage: string): string {
  const code = codeOrMessage || '';
  if (code.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code.includes('auth/weak-password')) {
    return 'Password must be at least 8 characters with letters and a number.';
  }
  if (
    code.includes('auth/invalid-credential') ||
    code.includes('auth/wrong-password') ||
    code.includes('auth/user-not-found')
  ) {
    return 'Incorrect email or password. Please check and try again.';
  }
  if (code.includes('auth/requires-recent-login')) {
    return 'For security, please sign out and sign back in before completing this action.';
  }
  if (code.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (code.includes('auth/network-request-failed')) {
    return 'Network error. Please check your internet connection and retry.';
  }
  if (code.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in window was closed before completing.';
  }
  if (code.includes('auth/operation-not-allowed')) {
    return 'This sign-in method is not enabled in Firebase Authentication.';
  }
  if (code.includes('missing-initial-state')) {
    return 'Browser storage blocked OAuth redirect. Please sign in with email & password.';
  }
  return 'Could not complete the request. Please check your details and try again.';
}

export function mapFirestoreError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'permission-denied') {
    return 'You do not have permission for this action.';
  }
  if (code === 'unavailable') {
    return 'Service is temporarily unreachable. Please check your connection.';
  }
  if (code === 'failed-precondition') {
    return 'A database index is still building. Please retry shortly.';
  }
  if (code === 'already-exists') {
    return 'That record already exists.';
  }
  return (err as Error)?.message || 'Something went wrong while saving your data.';
}
