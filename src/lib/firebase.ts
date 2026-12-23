import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Firebase Web App configuration is public client configuration. Security is
// enforced by Authentication, Firestore Rules and Storage Rules, not by hiding
// these values. Environment variables can override the defaults at deploy time.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyCeE0vYXGFakmf9Rl_wSGiCTc9WYBk1G80",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "ai-career-academy.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "ai-career-academy",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "ai-career-academy.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "1060825541446",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:1060825541446:web:6c4f7216213eaf1b859347",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-3BY5H2M266",
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.storageBucket &&
  firebaseConfig.messagingSenderId &&
  firebaseConfig.appId
);

let app: FirebaseApp | null = null;
if (firebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
}

export const firebaseApp = app;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const storage = app ? getStorage(app) : null;

// Analytics is optional and is only initialized in a supported browser.
// Avoid importing the Analytics SDK during server-side rendering.
export async function initializeFirebaseAnalytics() {
  if (!app || typeof window === "undefined" || !firebaseConfig.measurementId) return null;
  const analyticsSdk = await import("firebase/analytics");
  if (!(await analyticsSdk.isSupported())) return null;
  return analyticsSdk.getAnalytics(app);
}

export function requireFirebase() {
  if (!auth || !db || !storage) {
    throw new Error("Firebase could not be initialized. Check the Firebase Web App configuration.");
  }
  return { auth, db, storage };
}
