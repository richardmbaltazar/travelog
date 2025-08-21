import admin from 'firebase-admin';

const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
  .replace(/\r\n/g, '\n') // fix Windows CRLF
  .trim(); // remove accidental spaces

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: privateKey,
    }),
  });
}

export async function verifyUser(authHeader) {
  if (!authHeader) throw new Error('No authentication header');
  const idToken = authHeader.replace('Bearer ', '');

  const decoded = await admin.auth().verifyIdToken(idToken);

  if (!decoded) throw new Error('Failed to verify user!');

  const uid = decoded.uid;
  return uid;
}

export default admin;
