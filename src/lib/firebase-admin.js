import admin from 'firebase-admin';

export function getFirebaseAdmin() {
  if (!admin.apps.length) {
    const privateKey = process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
          .replace(/\r\n/g, '\n') // fix Windows CRLF
          .trim() // remove accidental spaces
      : '';

    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

    if (!privateKey || !projectId || !clientEmail) {
      throw new Error('Missing Firebase env vars');
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }
  return admin;
}

export async function verifyUser(authHeader) {
  if (!authHeader) throw new Error('No authentication header');
  const idToken = authHeader.replace('Bearer ', '');

  const decoded = await getFirebaseAdmin().auth().verifyIdToken(idToken);

  if (!decoded) throw new Error('Failed to verify user!');

  const uid = decoded.uid;
  return uid;
}
