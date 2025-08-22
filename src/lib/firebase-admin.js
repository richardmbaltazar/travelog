// src/lib/firebase-admin.js
import admin from 'firebase-admin';

// ---- Detect emulator vs prod
const IS_EMULATOR =
  process.env.FIREBASE_AUTH_EMULATOR_HOST ||
  process.env.NEXT_PUBLIC_USE_AUTH_EMULATOR === 'true';

// Use the SAME projectId your client uses (yours is "travelog-529e5")
const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'travelog-529e5';

// ---- Initialize Admin once
if (!admin.apps.length) {
  if (IS_EMULATOR) {
    // For emulator: no credentials; point to emulator via env var
    // Make sure the env is set somewhere before hitting this file:
    //   FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
    admin.initializeApp({ projectId: PROJECT_ID });
  } else if (
    process.env.FIREBASE_PRIVATE_KEY &&
    process.env.FIREBASE_CLIENT_EMAIL
  ) {
    // Prod with explicit service account fields from env
    const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      .replace(/\r\n/g, '\n')
      .trim();

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
  } else {
    // Fallback to ADC if running on GCP or you’ve set GOOGLE_APPLICATION_CREDENTIALS
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: PROJECT_ID,
    });
  }
}

// ---- Verify helper
export async function verifyUser(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error(
      'Missing Authorization header (expected: Bearer <ID_TOKEN>)'
    );
  }

  const idToken = authHeader.slice('Bearer '.length).trim();

  // Quick sanity: must be a 3-part JWT
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error(
      'Provided token is not a JWT. Did you send a custom token, access token, or undefined instead of an ID token?'
    );
  }

  // Optional: peek at header for debugging
  try {
    const header = JSON.parse(
      Buffer.from(parts[0], 'base64url').toString('utf8')
    );
    if (!header.kid && !IS_EMULATOR) {
      // Emulator tokens may not use a normal KID; in prod this is suspicious
      console.warn('JWT header has no "kid" — likely not a Firebase ID token.');
    }
  } catch {
    /* ignore */
  }

  // This works in both prod and emulator (when FIREBASE_AUTH_EMULATOR_HOST is set)
  const decoded = await admin.auth().verifyIdToken(idToken);
  if (!decoded) throw new Error('Failed to verify user ID token');

  return decoded.uid;
}

export default admin;
