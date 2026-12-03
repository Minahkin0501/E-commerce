import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth as getFirebaseAuth } from 'firebase-admin/auth';
import fs from 'node:fs';

let app;

/** Lazily initialises the Firebase Admin SDK and returns its Auth service. */
export function getAuth() {
  if (!app) {
    app = getApps()[0];
  }
  if (!app) {
    const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    let credential;
    if (keyPath && fs.existsSync(keyPath)) {
      credential = cert(JSON.parse(fs.readFileSync(keyPath, 'utf8')));
    } else if (process.env.FIREBASE_PROJECT_ID) {
      credential = cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
      });
    } else {
      throw new Error('Firebase Admin is not configured. See server/.env.example');
    }
    app = initializeApp({ credential });
  }
  return getFirebaseAuth(app);
}
