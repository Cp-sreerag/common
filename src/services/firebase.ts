import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

/**
 * True only when all required public Firebase Web App configuration variables
 * are supplied via environment variables (.env.local / build-time env).
 * Never hardcode project credentials or fall back to fake authentication.
 */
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
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Persist authentication across reloads on both web and Capacitor Android WebView
  setPersistence(auth, browserLocalPersistence).catch(() => {
    // Fallback silently to SDK default persistence if storage is restricted
  });
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
}

export { app, auth, db, googleProvider };

export function mapAuthError(codeOrMessage: string): string {
  const code = codeOrMessage || '';
  if (code.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters (use letters, numbers, or symbols).';
  }
  if (code.includes('auth/invalid-credential') || code.includes('auth/wrong-password') || code.includes('auth/user-not-found')) {
    return 'Incorrect email or password. Please try again or reset your password.';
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
    return 'This sign-in method is not enabled in Firebase Authentication yet.';
  }
  return 'Could not complete authentication. Please verify your details and try again.';
}
